import {describe, expect, test} from 'bun:test'
import {all, any, hasRole, isLoggedIn} from 'src/routes/common/pageHelpers.ts'
import {createSession} from 'src/routes/login/auth.ts'

function req(cookie?: string): Request {
  return {headers: new Headers(cookie ? {cookie} : {})} as unknown as Request
}

describe('pageHelpers', () => {
  test('isLoggedIn validates session cookie', () => {
    const adminToken = createSession('admin')
    expect(isLoggedIn(req(`session=${adminToken}`))).toBe(true)
    expect(isLoggedIn(req())).toBe(false)
    expect(isLoggedIn(req('session=invalid'))).toBe(false)
  })

  test('hasRole checks session role', () => {
    const adminToken = createSession('admin')
    const editorToken = createSession('editor')
    expect(hasRole('admin')(req(`session=${adminToken}`))).toBe(true)
    expect(hasRole('admin')(req(`session=${editorToken}`))).toBe(false)
    expect(hasRole('editor')(req(`session=${editorToken}`))).toBe(true)
    expect(hasRole('editor')(req())).toBe(false)
  })

  test('all and any compose guards', async () => {
    const adminToken = createSession('admin')
    const editorToken = createSession('editor')
    const adminOnly = all(isLoggedIn, hasRole('admin'))
    const eitherRole = any(hasRole('admin'), hasRole('editor'))

    expect(await adminOnly(req(`session=${adminToken}`))).toBe(true)
    expect(await adminOnly(req(`session=${editorToken}`))).toBe(false)
    expect(await adminOnly(req())).toBe(false)
    expect(await eitherRole(req(`session=${editorToken}`))).toBe(true)
    expect(await eitherRole(req())).toBe(false)
    expect(await all()(req())).toBe(true)
    expect(await any()(req())).toBe(false)
  })
})
