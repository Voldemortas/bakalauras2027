import {Database} from 'bun:sqlite'
import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {openDatabase} from 'src/db/database.ts'

let dir: string
let path: string
let migrations: string
const opened: Database[] = []

beforeEach(async () => {
  dir = (await Bun.$`mktemp -d`.text()).trim()
  path = `${dir}/out-db/database.db`
  migrations = `${dir}/migrations`
})

afterEach(async () => {
  for (const db of opened.splice(0)) db.close()
  await Bun.$`rm -rf ${dir}`
})

async function open(migrationsDir?: string) {
  const db = await openDatabase(path, migrationsDir)
  opened.push(db)
  return db
}

function version(db: Database) {
  return db.query<{user_version: number}, []>('PRAGMA user_version').get()!
    .user_version
}

function tables(db: Database) {
  return db
    .query<{name: string}, []>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"
    )
    .all()
    .map(({name}) => name)
}

function count(db: Database, table: string) {
  return db
    .query<{total: number}, []>(`SELECT count(*) AS total FROM ${table}`)
    .get()!.total
}

const seed = `
  INSERT INTO users VALUES ('ona', 'hash', 'editor', NULL);
  INSERT INTO sessions VALUES ('token', 'ona', 100);
  INSERT INTO map_bases (id, name, svg_url, calibration_points)
    VALUES ('base', 'Lietuva', '/base.svg', '[]');
  INSERT INTO regions VALUES ('region', 'Sasnava', 'pk_602', 'base');
  INSERT INTO user_maps (id, name, map_base, map_photo_url, transform,
    alignment_points, legend_area, created_by, edited_at) VALUES
    ('map', 'Mano', 'base', '/photo.png', '{}', '[]', NULL, 'ona', 100);
  INSERT INTO legends VALUES ('legend', 'Label', '#A0b1c2', 'map', 0);
  INSERT INTO region_legends VALUES ('legend', 'region');
`

const tagSeed = "INSERT INTO map_tags VALUES ('map', 'tag');"

async function writeMigration(name: string, sql: string) {
  await Bun.write(`${migrations}/${name}`, sql)
}

describe('migrations', () => {
  test('creates the database with the latest schema', async () => {
    const db = await open()

    expect(await Bun.file(path).exists()).toBe(true)
    expect(version(db)).toBe(5)
    expect(tables(db)).toEqual([
      'legends',
      'map_bases',
      'map_tags',
      'region_legends',
      'regions',
      'sessions',
      'user_maps',
      'users',
    ])
  })

  test('enables foreign keys on every connection', async () => {
    for (const db of [await open(), await open()]) {
      expect(db.query('PRAGMA foreign_keys').get()).toEqual({foreign_keys: 1})
    }
  })

  test('re-running keeps the schema and data', async () => {
    ;(await open()).run(
      "INSERT INTO users VALUES ('ona', 'hash', 'editor', NULL)"
    )

    const db = await open()

    expect(version(db)).toBe(5)
    expect(count(db, 'users')).toBe(1)
  })

  test('applies only pending migrations in numeric order', async () => {
    await writeMigration('001_first.sql', 'CREATE TABLE a (id INTEGER);')
    await open(migrations)
    await writeMigration(
      '002_second.sql',
      'CREATE TABLE b (id INTEGER);\nINSERT INTO b VALUES (1);'
    )
    await writeMigration('003_third.sql', 'INSERT INTO b VALUES (2);')
    await writeMigration('readme.md', 'not a migration')

    const db = await open(migrations)

    expect(version(db)).toBe(3)
    expect(tables(db)).toEqual(['a', 'b'])
    expect(count(db, 'b')).toBe(2)
  })

  test('a failed migration leaves the database unchanged', async () => {
    await writeMigration(
      '001_first.sql',
      'CREATE TABLE a (id INTEGER); INSERT INTO a VALUES (1);'
    )
    await open(migrations)
    await writeMigration('002_ok.sql', 'CREATE TABLE b (id INTEGER);')
    await writeMigration(
      '003_broken.sql',
      'DELETE FROM a;\nCREATE TABLE c (id INTEGER);\nINSERT INTO nope VALUES (1);'
    )

    await expect(openDatabase(path, migrations)).rejects.toThrow('nope')

    const db = new Database(path)
    opened.push(db)
    expect(version(db)).toBe(1)
    expect(tables(db)).toEqual(['a'])
    expect(count(db, 'a')).toBe(1)
  })

  test('a migration that leaves broken references is rolled back', async () => {
    await writeMigration(
      '001_deferred.sql',
      `CREATE TABLE a (id INTEGER PRIMARY KEY);
       CREATE TABLE b (a REFERENCES a(id) DEFERRABLE INITIALLY DEFERRED);
       INSERT INTO b VALUES (1);`
    )

    await expect(openDatabase(path, migrations)).rejects.toThrow('FOREIGN KEY')

    const db = new Database(path)
    opened.push(db)
    expect(version(db)).toBe(0)
    expect(tables(db)).toEqual([])
  })

  test('upgrading from the initial schema keeps existing rows', async () => {
    await writeMigration(
      '001_initial.sql',
      await Bun.file('migrations/001_initial.sql').text()
    )
    ;(await open(migrations)).run(seed)

    const db = await open()

    expect(version(db)).toBe(5)
    for (const table of tables(db)) {
      expect(count(db, table)).toBe(table === 'map_tags' ? 0 : 1)
    }
    expect(
      db.query('SELECT source, map_code, show_no_data FROM user_maps').all()
    ).toEqual([{source: '', map_code: null, show_no_data: 1}])
    db.run(
      "INSERT INTO map_bases (id, name, svg_url, calibration_points) VALUES ('new', 'n', 'u', '[]')"
    )
    expect(
      db
        .query(
          'SELECT is_published FROM map_bases UNION ALL SELECT is_published FROM user_maps'
        )
        .all()
    ).toEqual([{is_published: 1}, {is_published: 1}, {is_published: 1}])
    expect(
      db.query('SELECT legend_area, special_characters FROM map_bases').all()
    ).toEqual([
      {legend_area: null, special_characters: ''},
      {legend_area: null, special_characters: ''},
    ])
  })

  test('upgrading keeps a source that was already filled in', async () => {
    for (const name of [
      '001_initial.sql',
      '002_is_published_bases_cascade.sql',
      '003_base_legend.sql',
    ]) {
      await writeMigration(name, await Bun.file(`migrations/${name}`).text())
    }
    const old = await open(migrations)
    old.run(seed)
    old.run("UPDATE user_maps SET source = 'Atlasas', is_published = 0")

    const db = await open()

    expect(
      db.query('SELECT source, is_published FROM user_maps').all()
    ).toEqual([{source: 'Atlasas', is_published: 0}])
  })

  test('rejects a database newer than the known migrations', async () => {
    ;(await open()).run('PRAGMA user_version = 6')

    await expect(openDatabase(path)).rejects.toThrow('newer')
  })

  test.each([
    ['a gap', ['001_a.sql', '003_c.sql']],
    ['a duplicate number', ['001_a.sql', '001_b.sql']],
    ['a missing number', ['init.sql']],
  ])('rejects migration files with %s', async (_, names) => {
    for (const name of names) await writeMigration(name, 'SELECT 1;')

    await expect(openDatabase(path, migrations)).rejects.toThrow('numbered')
  })

  test('rejects a directory without migrations', async () => {
    await expect(openDatabase(path, dir)).rejects.toThrow('No migrations')
  })
})

describe('schema', () => {
  let db: Database

  beforeEach(async () => {
    db = await open()
    db.run(seed)
    db.run(tagSeed)
  })

  test.each([
    "INSERT INTO users (username, password_hash, role) VALUES ('jonas', 'h', 'user')",
    "UPDATE legends SET color = 'red'",
    "UPDATE user_maps SET transform = 'oops'",
    'UPDATE map_bases SET is_published = 2',
    'UPDATE user_maps SET is_published = 2',
    'UPDATE user_maps SET show_no_data = 2',
    "UPDATE map_bases SET legend_area = 'oops'",
  ])('rejects %s', (sql) => {
    expect(() => db.run(sql)).toThrow('CHECK')
  })

  test('disclosed info is optional text and defaults to null', () => {
    db.run(
      "INSERT INTO users (username, password_hash, role) VALUES ('jonas', 'h', 'admin')"
    )
    const info = db.query(
      "SELECT disclosed_info FROM users WHERE username = 'jonas'"
    )

    expect(info.get()).toEqual({disclosed_info: null})
    db.run("UPDATE users SET disclosed_info = 'Jonas' WHERE username = 'jonas'")
    expect(info.get()).toEqual({disclosed_info: 'Jonas'})
  })

  test.each(['', '   '])('rejects the blank tag "%s"', (tag) => {
    expect(() =>
      db.run("INSERT INTO map_tags VALUES ('map', ?)", [tag])
    ).toThrow('CHECK')
  })

  test('rejects the same tag twice on a map', () => {
    expect(() => db.run(tagSeed)).toThrow('UNIQUE')
  })

  test('deleting a user deletes sessions and keeps maps without owner', () => {
    db.run("DELETE FROM users WHERE username = 'ona'")

    expect(count(db, 'sessions')).toBe(0)
    expect(db.query('SELECT created_by FROM user_maps').all()).toEqual([
      {created_by: null},
    ])
  })

  test('renaming a user follows to sessions and maps', () => {
    db.run("UPDATE users SET username = 'ona2'")

    expect(db.query('SELECT username FROM sessions').get()).toEqual({
      username: 'ona2',
    })
    expect(db.query('SELECT created_by FROM user_maps').get()).toEqual({
      created_by: 'ona2',
    })
  })

  test('deleting a map deletes its tags, legends and their regions', () => {
    db.run('DELETE FROM user_maps')

    expect(count(db, 'map_tags')).toBe(0)
    expect(count(db, 'legends')).toBe(0)
    expect(count(db, 'region_legends')).toBe(0)
    expect(count(db, 'regions')).toBe(1)
  })

  test.each(['legends', 'regions'])(
    'deleting from %s deletes the region legend links',
    (table) => {
      db.run(`DELETE FROM ${table}`)

      expect(count(db, 'region_legends')).toBe(0)
    }
  )

  test('deleting a map base deletes its regions, maps, tags and legends', () => {
    db.run('DELETE FROM map_bases')

    for (const table of [
      'regions',
      'user_maps',
      'map_tags',
      'legends',
      'region_legends',
    ]) {
      expect(count(db, table)).toBe(0)
    }
    expect(count(db, 'users')).toBe(1)
  })
})
