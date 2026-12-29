import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createUser} from 'src/routes/admin/createUser.ts'
import {deleteUser} from 'src/routes/admin/deleteUser.ts'
import {getAdminParams} from 'src/routes/admin/getAdminParams.ts'
import {
  createSession,
  findUser,
  validateSession,
} from 'src/routes/login/auth.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
})

afterEach(() => database.cleanup())

function request({
  body = '',
  token,
  username,
}: {body?: string; token?: string; username?: string} = {}) {
  return {
    url: 'http://localhost/admin',
    headers: new Headers(token ? {cookie: `session=${token}`} : {}),
    params: {username},
    json: async () => JSON.parse(body),
  } as unknown as Request
}

const create = (username: unknown, token = createSession('admin')) =>
  createUser(request({body: JSON.stringify({username}), token}))

const usernames = () =>
  database.db
    .query<{username: string}, []>(
      'SELECT username FROM users ORDER BY username'
    )
    .all()
    .map(({username}) => username)

function addMap(id: string, name: string, author: string) {
  database.db.run(
    "INSERT OR IGNORE INTO map_bases (id, name, svg_url, calibration_points) VALUES ('base', 'B', 'u', '[]')"
  )
  database.db
    .query(
      `INSERT INTO user_maps
        (id, name, map_base, map_photo_url, transform, alignment_points, created_by, edited_at)
      VALUES (?, ?, 'base', 'u', '{}', '[]', ?, 1)`
    )
    .run(id, name, author)
}

describe('createUser', () => {
  test('creates an editor who can sign in with the generated password', async () => {
    const response = await create('  Jonas.P  ')

    expect(response.status).toBe(201)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const {username, password} = (await response.json()) as {
      username: string
      password: string
    }
    expect(username).toBe('Jonas.P')
    expect(password).toHaveLength(16)
    const {passwordHash} = findUser('Jonas.P')!
    expect(passwordHash).toStartWith('$argon2id$')
    expect(await Bun.password.verify(password, passwordHash)).toBe(true)
    expect(validateSession(createSession('Jonas.P'))!.role).toBe('editor')
  })

  test('gives every user a different password', async () => {
    const first = await (await create('a1')).json()
    const second = await (await create('a2')).json()

    expect(first).not.toHaveProperty(
      'password',
      (second as {password: string}).password
    )
  })

  test('does not overwrite a user with the same name', async () => {
    const response = await create('editor')

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      errors: ['Toks vartotojas jau yra.'],
    })
    expect(
      await Bun.password.verify('pass', findUser('editor')!.passwordHash)
    ).toBe(true)
  })

  test.each([
    ['jonas', 'Jonas'],
    ['žygis', 'ŽYGIS'],
  ])('does not add %s again as %s', async (first, second) => {
    await create(first)

    const response = await create(second)

    expect(await response.json()).toEqual({
      errors: ['Toks vartotojas jau yra.'],
    })
    expect(usernames()).not.toContain(second)
  })

  test.each(['', '   ', '..', 'a/b', 'a b', '-a', 'a'.repeat(33)])(
    'rejects the username "%s"',
    async (username) => {
      const response = await create(username)

      expect(response.status).toBe(400)
      expect(usernames()).toEqual(['admin', 'editor'])
    }
  )

  test('rejects a body without a username', async () => {
    const token = createSession('admin')
    for (const body of ['{', 'null', '{}', '{"username": 1}']) {
      const response = await createUser(request({body, token}))
      expect(await response.json()).toEqual({errors: ['Neteisingi duomenys.']})
    }
  })

  test('does not exist for editors and visitors', async () => {
    for (const token of [createSession('editor'), '']) {
      expect((await create('naujas', token)).status).toBe(404)
    }
    expect(usernames()).toEqual(['admin', 'editor'])
  })
})

describe('deleteUser', () => {
  const remove = (username: string, token = createSession('admin')) =>
    deleteUser(request({username, token}))

  test('deletes the user and their sessions but keeps their maps', async () => {
    addMap('map00001', 'Tarmės', 'editor')
    const session = createSession('editor')

    const response = await remove('editor')

    expect(response.status).toBe(204)
    expect(usernames()).toEqual(['admin'])
    expect(validateSession(session)).toBeNull()
    expect(
      database.db.query('SELECT id, created_by FROM user_maps').all()
    ).toEqual([{id: 'map00001', created_by: null}])
  })

  test('does not let admins delete themselves', async () => {
    const response = await remove('admin')

    expect(response.status).toBe(400)
    expect(usernames()).toEqual(['admin', 'editor'])
  })

  test('is not found for an unknown user', async () => {
    expect((await remove('nobody')).status).toBe(404)
  })

  test('does not exist for editors and visitors', async () => {
    for (const token of [createSession('editor'), '']) {
      expect((await remove('editor', token)).status).toBe(404)
    }
    expect(usernames()).toEqual(['admin', 'editor'])
  })
})

describe('getAdminParams', () => {
  test('lists users with their last activity', () => {
    const token = createSession('admin')
    const week = 7 * 24 * 60 * 60 * 1000
    const insert = database.db.query(
      "INSERT INTO sessions VALUES (?, 'editor', ?)"
    )
    insert.run('older', week + 3)
    insert.run('newer', week + 5)
    const {users, currentUsername} = getAdminParams(request({token}))!

    expect(currentUsername).toBe('admin')
    expect(users).toEqual([
      {username: 'admin', role: 'admin', lastSeenAt: expect.any(Number)},
      {username: 'editor', role: 'editor', lastSeenAt: 5},
    ])
  })

  test('gives nothing to visitors', () => {
    expect(getAdminParams(request())).toBeNull()
  })
})
