import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {all, any, hasRole, isLoggedIn} from 'src/routes/common/pageHelpers.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'

let restore: () => void

beforeEach(() => {
  restore = mockSessions({admin: 'admin', editor: 'editor'})
})

afterEach(() => restore())

function req(cookie?: string): Request {
  return {headers: new Headers(cookie ? {cookie} : {})} as unknown as Request
}

describe('pageHelpers', () => {
  test('isLoggedIn validates session cookie', () => {
    expect(isLoggedIn(req('session=admin'))).toBe(true)
    expect(isLoggedIn(req())).toBe(false)
    expect(isLoggedIn(req('session=invalid'))).toBe(false)
  })

  test('hasRole checks session role', () => {
    expect(hasRole('admin')(req('session=admin'))).toBe(true)
    expect(hasRole('admin')(req('session=editor'))).toBe(false)
    expect(hasRole('editor')(req('session=editor'))).toBe(true)
    expect(hasRole('editor')(req())).toBe(false)
  })

  test('all and any compose guards', async () => {
    const adminOnly = all(isLoggedIn, hasRole('admin'))
    const eitherRole = any(hasRole('admin'), hasRole('editor'))

    expect(await adminOnly(req('session=admin'))).toBe(true)
    expect(await adminOnly(req('session=editor'))).toBe(false)
    expect(await adminOnly(req())).toBe(false)
    expect(await eitherRole(req('session=editor'))).toBe(true)
    expect(await eitherRole(req())).toBe(false)
    expect(await all()(req())).toBe(true)
    expect(await any()(req())).toBe(false)
  })
})
