import {Database} from 'bun:sqlite'

export const DATABASE_PATH = 'out-db/database.db'
const MIGRATIONS_DIR = 'migrations'

async function readMigrations(dir: string): Promise<string[]> {
  const files = (await Bun.$`ls ${dir}`.text())
    .split('\n')
    .filter((file) => file.endsWith('.sql'))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
  if (files.length === 0) throw new Error(`No migrations in ${dir}`)

  const numbered = files.map((file, index) => {
    if (parseInt(file, 10) !== index + 1) {
      throw new Error(`Migrations must be numbered 1, 2, 3, ...: ${file}`)
    }
    return Bun.file(`${dir}/${file}`).text()
  })
  return Promise.all(numbered)
}

function migrate(db: Database, migrations: string[]) {
  db.transaction(() => {
    const {user_version: version} = db
      .query<{user_version: number}, []>('PRAGMA user_version')
      .get()!
    if (version > migrations.length) {
      throw new Error(`Database version ${version} is newer than the code`)
    }
    if (version === migrations.length) return
    for (const sql of migrations.slice(version)) db.run(sql)
    if (db.query('PRAGMA foreign_key_check').get()) {
      throw new Error('FOREIGN KEY check failed after migrating')
    }
    db.run(`PRAGMA user_version = ${migrations.length}`)
  }).immediate()
}

export async function openDatabase(
  path: string,
  migrationsDir = MIGRATIONS_DIR
): Promise<Database> {
  const migrations = await readMigrations(migrationsDir)
  await Bun.$`mkdir -p $(dirname ${path})`
  const db = new Database(path, {create: true})
  try {
    db.run('PRAGMA foreign_keys = OFF')
    migrate(db, migrations)
    db.run('PRAGMA foreign_keys = ON')
  } catch (error) {
    db.close()
    throw error
  }
  return db
}
