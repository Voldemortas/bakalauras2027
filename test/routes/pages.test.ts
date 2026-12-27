import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from 'bun:test'
import {isLoggedIn} from 'src/routes/common/pageHelpers.ts'
import * as auth from 'src/routes/login/auth.ts'
import {pageEntries, routes} from 'src/routes/pages.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'

beforeEach(() => {
  mockSessions({token: 'admin'})
})

afterEach(() => mock.restore())

function req(cookie?: string): Request {
  return {headers: new Headers(cookie ? {cookie} : {})} as unknown as Request
}

describe('pages and routes', () => {
  const call = (value: unknown, request = req()): Promise<Response> =>
    (value as (req: Request) => Promise<Response>)(request)

  test('pageEntries lists client bundles and guards from all pages', () => {
    expect(pageEntries).toHaveLength(8)
    expect(pageEntries).toEqual(
      expect.arrayContaining([
        {
          component: 'src/routes/landing/Landing.tsx',
          jsPathname: 'landing',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/example/Example.tsx',
          jsPathname: 'example',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/upload/Upload.tsx',
          jsPathname: 'upload',
          guard: isLoggedIn,
          css: expect.any(Array),
        },
        {
          component: 'src/routes/login/Login.tsx',
          jsPathname: 'login',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/base/BaseList.tsx',
          jsPathname: 'baselist',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/base/BaseNew.tsx',
          jsPathname: 'basenew',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/base/BasePreview.tsx',
          jsPathname: 'basepreview',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/base/BaseEdit.tsx',
          jsPathname: 'baseedit',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
      ])
    )
  })

  test('routes include stylesheets and client bundles', () => {
    expect(Object.keys(routes)).toEqual(
      expect.arrayContaining([
        '/styles/main.css',
        '/common/zoom.css',
        '/base/base.css',
        '/login/login.css',
        '/upload/upload.css',
        '/client/:file',
      ])
    )
  })

  test('serves public landing and dynamic example pages', async () => {
    const landing = await call(routes['/'])
    expect(landing.status).toBe(200)
    expect(await landing.text()).toContain(
      "import Page from '/client/landing.js'"
    )

    const example = await call(routes['/example'])
    expect(example.status).toBe(200)
    expect(await example.text()).toContain('globalThis.params = {"minutes":')
  })

  test('guards upload page', async () => {
    expect((await call(routes['/upload'])).status).toBe(404)
    const authed = await call(routes['/upload'], req('session=token'))
    expect(authed.status).toBe(200)
    expect(await authed.text()).toContain(
      "import Page from '/client/upload.js'"
    )
  })

  test('serves the base creation page to admins only', async () => {
    mockSessions({boss: 'admin', writer: 'editor'})
    const methods = routes['/base/new'] as Record<string, unknown>

    for (const request of [req(), req('session=writer')]) {
      expect((await call(methods.GET, request)).status).toBe(404)
    }
    const page = await call(methods.GET, req('session=boss'))
    expect(page.status).toBe(200)
    const html = await page.text()
    expect(html).toContain("import Page from '/client/basenew.js'")
    expect(html).toContain('<link rel="stylesheet" href="/base/base.css" />')
    expect(html).toContain('<link rel="stylesheet" href="/common/zoom.css" />')
  })

  test('login GET renders login page and POST handles login', async () => {
    spyOn(auth, 'findUser').mockReturnValue({
      username: 'admin',
      passwordHash: await Bun.password.hash('admin', 'argon2id'),
    })
    const createSession = spyOn(auth, 'createSession').mockReturnValue('token')
    const methods = routes['/login'] as Record<string, unknown>
    const form = new FormData()
    form.set('username', 'admin')
    form.set('password', 'admin')
    const post = await call(
      methods.POST,
      new Request('http://localhost/login', {method: 'POST', body: form})
    )
    expect(post.status).toBe(303)
    expect(post.headers.get('location')).toBe('/upload')
    expect(createSession).toHaveBeenCalledWith('admin')

    const get = await call(methods.GET)
    const html = await get.text()
    expect(html).toContain("import Page from '/client/login.js'")
    expect(html).toContain('<link rel="stylesheet" href="/login/login.css" />')
  })

  test('/logout clears session and redirects to /login', async () => {
    const methods = routes['/logout'] as Record<string, unknown>
    const authed = req('session=token')
    expect((await call(routes['/upload'], authed)).status).toBe(200)

    for (const handler of [methods.GET, methods.POST]) {
      const res = await call(handler, authed)
      expect(res.status).toBe(303)
      expect(res.headers.get('location')).toBe('/login')
      expect((await call(routes['/upload'], authed)).status).toBe(404)
    }
  })
})
