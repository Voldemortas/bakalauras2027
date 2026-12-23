import {describe, expect, test} from 'bun:test'
import {isLoggedIn} from 'src/routes/common/pageHelpers.ts'
import {createSession} from 'src/routes/login/auth.ts'
import {handleLogout} from 'src/routes/login/logout.ts'

function req(cookie?: string): Request {
  return {headers: new Headers(cookie ? {cookie} : {})} as unknown as Request
}

describe('handleLogout', () => {
  test('clears session and redirects to /login', async () => {
    const token = createSession('admin')
    const request = req(`session=${token}`)
    expect(isLoggedIn(request)).toBe(true)

    const res = await handleLogout(request)
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/login')
    expect(isLoggedIn(request)).toBe(false)
  })

  test('redirects to /login without a session', async () => {
    const res = await handleLogout(req())
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/login')
  })
})
