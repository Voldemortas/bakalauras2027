import {describe, expect, test} from 'bun:test'
import {
  clearSessionCookie,
  createSession,
  extendSession,
  getSessionFromRequest,
  getSessionToken,
  removeSession,
  sessionCookie,
  validateSession,
} from 'src/routes/login/auth.ts'

function req(cookie?: string): Request {
  return {headers: new Headers(cookie ? {cookie} : {})} as unknown as Request
}

describe('auth sessions', () => {
  test('createSession + validateSession returns user info', () => {
    const token = createSession('admin')
    expect(validateSession(token)).toEqual({username: 'admin', role: 'admin'})
  })

  test('validateSession returns null for unknown token', () => {
    expect(validateSession('nope')).toBeNull()
  })

  test('validateSession removes expired session', () => {
    const token = createSession('admin')
    const realNow = Date.now
    Date.now = () => realNow() + 8 * 24 * 60 * 60 * 1000
    try {
      expect(validateSession(token)).toBeNull()
      // removed after expiry
      Date.now = realNow
      // recreated map entry is gone; validating again still null
      expect(validateSession(token)).toBeNull()
    } finally {
      Date.now = realNow
    }
  })

  test('validateSession returns null when user no longer exists', () => {
    const token = createSession('ghost')
    expect(validateSession(token)).toBeNull()
  })

  test('removeSession removes session', () => {
    const token = createSession('editor')
    expect(validateSession(token)).not.toBeNull()
    removeSession(token)
    expect(validateSession(token)).toBeNull()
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
