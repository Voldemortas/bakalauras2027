import {describe, expect, test} from 'bun:test'
import {handleLoginPost} from 'src/routes/login/login.ts'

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

  test('sets session cookie header (real runtime, no happy-dom response stripping)', () => {
    const proc = Bun.spawnSync(
      [
        'bun',
        '-e',
        `
import {handleLoginPost} from './src/routes/login/login.ts'
const f=new FormData(); f.set('username','admin'); f.set('password','admin')
const r=await handleLoginPost(new Request('http://x/login',{method:'POST',body:f}))
console.log(r.headers.get('set-cookie') ?? '')
`,
      ],
      {cwd: process.cwd(), env: process.env}
    )
    const out = proc.stdout.toString()
    expect(out).toContain('session=')
    expect(out).toContain('HttpOnly')
    expect(out).toContain('Path=/')
  })

  test('rejects wrong password', async () => {
    const res = await handleLoginPost(makeReq('admin', 'wrong'))
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/login?error=1')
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
