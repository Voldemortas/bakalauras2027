import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {ensureAdmin} from 'src/routes/login/admin.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  database.db.run("DELETE FROM users WHERE role = 'admin'")
})

afterEach(() => database.cleanup())

function user(username: string) {
  return database.db
    .query<{password_hash: string; role: string}, [string]>(
      'SELECT password_hash, role FROM users WHERE username = ?'
    )
    .get(username)
}

describe('ensureAdmin', () => {
  test('creates the admin with an argon2id password hash', async () => {
    await ensureAdmin(database.db, {
      ADMIN_USERNAME: 'boss',
      ADMIN_PASSWORD: 'secret',
    })

    const {password_hash, role} = user('boss')!
    expect(role).toBe('admin')
    expect(password_hash).toStartWith('$argon2id$')
    expect(await Bun.password.verify('secret', password_hash)).toBe(true)
  })

  test.each([
    {},
    {ADMIN_USERNAME: 'boss'},
    {ADMIN_PASSWORD: 'secret'},
    {ADMIN_USERNAME: '', ADMIN_PASSWORD: 'secret'},
    {ADMIN_USERNAME: 'boss', ADMIN_PASSWORD: ''},
  ])('asks to update .env when given %o', async (env) => {
    await expect(ensureAdmin(database.db, env)).rejects.toThrow('.env')
    expect(user('boss')).toBeNull()
  })

  test('refuses a username taken by a non-admin', async () => {
    await expect(
      ensureAdmin(database.db, {
        ADMIN_USERNAME: 'editor',
        ADMIN_PASSWORD: 'secret',
      })
    ).rejects.toThrow('"editor" is already taken')
    expect(user('editor')!.role).toBe('editor')
  })

  test('ignores the variables when an admin exists', async () => {
    database.db.run("UPDATE users SET role = 'admin'")

    await ensureAdmin(database.db, {})
    await ensureAdmin(database.db, {
      ADMIN_USERNAME: 'boss',
      ADMIN_PASSWORD: 'secret',
    })

    expect(user('boss')).toBeNull()
  })
})
