import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {isLoggedIn} from 'src/routes/common/pageHelpers.ts'
import {handleLogout} from 'src/routes/login/logout.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'

let restore: () => void

beforeEach(() => {
  restore = mockSessions({token: 'admin'})
})

afterEach(() => restore())

function req(cookie?: string): Request {
  return {headers: new Headers(cookie ? {cookie} : {})} as unknown as Request
}

describe('handleLogout', () => {
  test('clears session and redirects to /login', async () => {
    const request = req('session=token')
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
