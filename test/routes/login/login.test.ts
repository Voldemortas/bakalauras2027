import {
  afterEach,
  beforeEach,
  describe,
  expect,
  type Mock,
  spyOn,
  test,
} from 'bun:test'
import * as auth from 'src/routes/login/auth.ts'
import {handleLoginPost} from 'src/routes/login/login.ts'

const passwords: Record<string, string> = {admin: 'admin', editor: 'pass'}
const hashes = new Map<string, string>()
for (const [username, password] of Object.entries(passwords)) {
  hashes.set(username, await Bun.password.hash(password, 'argon2id'))
}

let findUser: Mock<typeof auth.findUser>
let createSession: Mock<typeof auth.createSession>
let sessionCookie: Mock<typeof auth.sessionCookie>

beforeEach(() => {
  findUser = spyOn(auth, 'findUser').mockImplementation((username) => {
    const passwordHash = hashes.get(username)
    return passwordHash ? {username, passwordHash} : null
  })
  createSession = spyOn(auth, 'createSession').mockReturnValue('token')
  sessionCookie = spyOn(auth, 'sessionCookie')
})

afterEach(() => {
  findUser.mockRestore()
  createSession.mockRestore()
  sessionCookie.mockRestore()
})

function makeReq(username?: string, password?: string) {
  const form = new FormData()
  if (username !== undefined) form.set('username', username)
  if (password !== undefined) form.set('password', password)
  return new Request('http://x/login', {method: 'POST', body: form})
}

describe('handleLoginPost', () => {
  test('redirects to /upload on valid credentials', async () => {
    const res = await handleLoginPost(makeReq('admin', 'admin'))
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/upload')
  })

  test('redirects to /upload on valid non-admin credentials', async () => {
    const res = await handleLoginPost(makeReq('editor', 'pass'))
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/upload')
  })

  test('creates a session and sets its cookie', async () => {
    await handleLoginPost(makeReq('admin', 'admin'))

    expect(createSession).toHaveBeenCalledWith('admin')
    expect(sessionCookie).toHaveBeenCalledWith('token')
  })

  test('rejects wrong password', async () => {
    const res = await handleLoginPost(makeReq('admin', 'wrong'))
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/login?error=1')
    expect(createSession).not.toHaveBeenCalled()
  })

  test('rejects unknown user and missing fields', async () => {
    const res = await handleLoginPost(makeReq('nobody', 'pass'))
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/login?error=1')

    const res2 = await handleLoginPost(makeReq())
    expect(res2.status).toBe(303)
    expect(res2.headers.get('location')).toBe('/login?error=1')
  })
})
