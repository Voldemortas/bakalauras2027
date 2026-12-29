import {afterAll, beforeAll, describe, expect, test} from 'bun:test'
import {
  clearSessionCookie,
  createSession,
  extendSession,
  findUser,
  getSessionFromRequest,
  getSessionToken,
  lastActivity,
  removeExpiredSessions,
  removeSession,
  sessionCookie,
  validateSession,
} from 'src/routes/login/auth.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeAll(async () => {
  database = await useTestDatabase()
})

afterAll(() => database.cleanup())

function req(cookie?: string): Request {
  return {headers: new Headers(cookie ? {cookie} : {})} as unknown as Request
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

function sessionRows() {
  return database.db
    .query<{token_hash: string; expires_at: number}, []>(
      'SELECT token_hash, expires_at FROM sessions'
    )
    .all()
}

describe('auth sessions', () => {
  test('findUser returns the stored password hash', async () => {
    const {username, passwordHash} = findUser('editor')!

    expect(username).toBe('editor')
    expect(await Bun.password.verify('pass', passwordHash)).toBe(true)
    expect(findUser('nobody')).toBeNull()
  })

  test('createSession + validateSession returns user info', () => {
    const token = createSession('admin')
    expect(validateSession(token)).toEqual({username: 'admin', role: 'admin'})
  })

  test('validateSession returns null for unknown token', () => {
    expect(validateSession('nope')).toBeNull()
  })

  test('validateSession rejects an expired session without writing', () => {
    database.db.run('DELETE FROM sessions')
    const token = createSession('admin')
    const realNow = Date.now
    Date.now = () => realNow() + 8 * 24 * 60 * 60 * 1000
    try {
      expect(validateSession(token)).toBeNull()
    } finally {
      Date.now = realNow
    }
    expect(sessionRows()).toHaveLength(1)
  })

  test('deleting a user ends their sessions', () => {
    database.db.run(
      "INSERT INTO users (username, password_hash, role) VALUES ('gone', 'h', 'editor')"
    )
    const token = createSession('gone')
    database.db.run("DELETE FROM users WHERE username = 'gone'")

    expect(validateSession(token)).toBeNull()
  })

  test('stores only the token hash, valid for a week', () => {
    database.db.run('DELETE FROM sessions')
    const before = Date.now()
    const token = createSession('admin')

    const rows = sessionRows()
    expect(rows).toHaveLength(1)
    expect(rows[0]!.token_hash).toBe(
      new Bun.CryptoHasher('sha256').update(token).digest('hex')
    )
    expect(JSON.stringify(rows)).not.toContain(token)
    expect(rows[0]!.expires_at - before).toBeGreaterThanOrEqual(WEEK_MS)
    expect(rows[0]!.expires_at - Date.now()).toBeLessThanOrEqual(WEEK_MS)
  })

  test.each([
    ['creating a session', () => createSession('admin'), 1],
    ['removing expired sessions', () => removeExpiredSessions(), 0],
  ])('%s deletes expired sessions', (_, act, left) => {
    database.db.run('DELETE FROM sessions')
    database.db.run("INSERT INTO sessions VALUES ('old', 'admin', 1)")

    act()

    expect(sessionRows()).toHaveLength(left)
  })

  test('using a session puts its expiry back to a week from now', () => {
    database.db.run('DELETE FROM sessions')
    const realNow = Date.now
    const base = realNow()
    const expiresAt = () => sessionRows()[0]!.expires_at
    try {
      Date.now = () => base
      const token = createSession('editor')

      Date.now = () => base + 30_000
      validateSession(token)
      expect(expiresAt()).toBe(base + WEEK_MS)

      Date.now = () => base + 120_000
      expect(validateSession(token)).toEqual({
        username: 'editor',
        role: 'editor',
      })
      expect(expiresAt()).toBe(base + 120_000 + WEEK_MS)
      expect(lastActivity()).toEqual(new Map([['editor', base + 120_000]]))
    } finally {
      Date.now = realNow
    }
  })

  test('removeSession removes session', () => {
    const token = createSession('editor')
    expect(validateSession(token)).not.toBeNull()
    removeSession(token)
    expect(validateSession(token)).toBeNull()
  })

  test('a user can be logged in on several devices', () => {
    const laptop = createSession('editor')
    const phone = createSession('editor')

    expect(validateSession(laptop)).not.toBeNull()
    expect(validateSession(phone)).not.toBeNull()

    removeSession(laptop)

    expect(validateSession(laptop)).toBeNull()
    expect(validateSession(phone)).not.toBeNull()
  })

  test('extendSession extends active session', () => {
    const token = createSession('admin')
    const realNow = Date.now
    const base = realNow()
    Date.now = () => base + 6 * 24 * 60 * 60 * 1000
    try {
      expect(extendSession(token)).toBe(true)
      // after extension from "base+6d", expiry is base+6d+7d = base+13d
      Date.now = () => base + 12 * 24 * 60 * 60 * 1000
      expect(validateSession(token)).toEqual({username: 'admin', role: 'admin'})
    } finally {
      Date.now = realNow
    }
  })

  test('extendSession returns false for missing session', () => {
    expect(extendSession('missing')).toBe(false)
  })

  test('extendSession removes expired session', () => {
    const token = createSession('admin')
    const realNow = Date.now
    Date.now = () => realNow() + 8 * 24 * 60 * 60 * 1000
    try {
      expect(extendSession(token)).toBe(false)
    } finally {
      Date.now = realNow
    }
    expect(validateSession(token)).toBeNull()
  })

  test('getSessionFromRequest reads cookie and validates', () => {
    const token = createSession('editor')
    expect(getSessionFromRequest(req(`session=${token}`))).toEqual({
      username: 'editor',
      role: 'editor',
    })
    expect(getSessionFromRequest(req())).toBeNull()
    expect(getSessionFromRequest(req('session=bad'))).toBeNull()
  })

  test('getSessionFromRequest parses cookies with extra/empty parts', () => {
    const token = createSession('admin')
    expect(
      getSessionFromRequest(req(`foo=bar; ; session=${token}; baz=qux=1`))
    ).toEqual({username: 'admin', role: 'admin'})
  })

  test('getSessionToken reads the session cookie', () => {
    expect(getSessionToken(req('foo=bar; session=abc; baz=1'))).toBe('abc')
    expect(getSessionToken(req())).toBeUndefined()
  })

  test('sessionCookie builds cookie header value', () => {
    expect(sessionCookie('abc')).toBe(
      'session=abc; HttpOnly; Path=/; SameSite=Lax'
    )
    expect(sessionCookie('a b')).toContain('session=a%20b')
  })

  test('clearSessionCookie expires the session cookie', () => {
    expect(clearSessionCookie()).toBe(
      'session=; Max-Age=0; HttpOnly; Path=/; SameSite=Lax'
    )
  })
})
