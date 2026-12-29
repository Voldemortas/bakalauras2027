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
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  mockSessions({token: 'admin'})
})

afterEach(async () => {
  mock.restore()
  await database.cleanup()
})

function req(cookie?: string): Request {
  return {headers: new Headers(cookie ? {cookie} : {})} as unknown as Request
}

describe('pages and routes', () => {
  const call = (value: unknown, request = req()): Promise<Response> =>
    (value as (req: Request) => Promise<Response>)(request)

  test('pageEntries lists client bundles and guards from all pages', () => {
    expect(pageEntries).toHaveLength(19)
    expect(pageEntries).toEqual(
      expect.arrayContaining([
        {
          component: 'src/routes/landing/Landing.tsx',
          jsPathname: 'landing',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/group/Groups.tsx',
          jsPathname: 'groups',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/group/GroupEmbedded.tsx',
          jsPathname: 'groupembedded',
          guard: expect.any(Function),
          css: expect.any(Array),
          isBare: true,
        },
        {
          component: 'src/routes/group/GroupView.tsx',
          jsPathname: 'groupview',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/group/RegionView.tsx',
          jsPathname: 'regionview',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/map/MapNew.tsx',
          jsPathname: 'mapnew',
          guard: isLoggedIn,
          css: expect.any(Array),
        },
        {
          component: 'src/routes/map/MapList.tsx',
          jsPathname: 'maplist',
          guard: isLoggedIn,
          css: expect.any(Array),
        },
        {
          component: 'src/routes/map/MapEdit.tsx',
          jsPathname: 'mapedit',
          guard: isLoggedIn,
          css: expect.any(Array),
        },
        {
          component: 'src/routes/map/MapPreview.tsx',
          jsPathname: 'mappreview',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/map/MapView.tsx',
          jsPathname: 'mapview',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/map/MapEmbedded.tsx',
          jsPathname: 'mapembedded',
          guard: expect.any(Function),
          css: expect.any(Array),
          isBare: true,
        },
        {
          component: 'src/routes/login/Login.tsx',
          jsPathname: 'login',
          guard: expect.any(Function),
          css: expect.any(Array),
        },
        {
          component: 'src/routes/user/UserPanel.tsx',
          jsPathname: 'userpanel',
          guard: isLoggedIn,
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
        '/common/list.css',
        '/login/login.css',
        '/map/map.css',
        '/map/mapViewer.css',
        '/landing/landing.css',
        '/map/:id/data.json',
        '/map/:id/generated.svg',
        '/map/:id/embedded.html',
        '/group',
        '/group/:maps/all/data.json',
        '/group/:maps/all/generated.svg',
        '/group/:maps/all/embedded.html',
        '/group/:maps/all/view',
        '/group/:maps/:region/view',
        '/group/group.css',
        '/user',
        '/user/info',
        '/user/password',
        '/user/user.css',
        '/client/:file',
      ])
    )
  })

  test('has no svg with the uploaded photo', () => {
    expect(Object.keys(routes)).not.toContain('/map/:id/combined.svg')
  })

  test('serves the public landing page', async () => {
    const landing = await call(routes['/'])
    expect(landing.status).toBe(200)
    expect(await landing.text()).toContain(
      "import Page from '/client/landing.js'"
    )
  })

  test('serves the map creation page to signed in users only', async () => {
    mockSessions({writer: 'editor'})
    const {GET} = routes['/map/new'] as Record<string, unknown>

    expect((await call(GET)).status).toBe(404)
    const authed = await call(GET, req('session=writer'))
    expect(authed.status).toBe(200)
    expect(await authed.text()).toContain(
      "import Page from '/client/mapnew.js'"
    )
  })

  test('serves the user panel to signed in users only', async () => {
    mockSessions({writer: 'editor'})
    const {GET} = routes['/user'] as Record<string, unknown>

    expect((await call(GET)).status).toBe(404)
    const page = await call(GET, req('session=writer'))
    expect(page.status).toBe(200)
    const html = await page.text()
    expect(html).toContain("import Page from '/client/userpanel.js'")
    expect(html).toContain('"username":"editor"')
    expect(html).toContain('<link rel="stylesheet" href="/user/user.css" />')
  })

  test.each([
    ['/user/info', {disclosedInfo: 'Vardenis'}, 'disclosed_info'],
    [
      '/user/password',
      {currentPassword: 'pass', newPassword: 'naujas-slaptas'},
      'password_hash',
    ],
  ])('PUT %s changes the %s of the user', async (path, body, column) => {
    mockSessions({writer: 'editor'})
    const {PUT} = routes[path as '/user/info'] as Record<string, unknown>
    const stored = () =>
      database.db
        .query(`SELECT ${column} FROM users WHERE username = 'editor'`)
        .get()
    const before = stored()

    const response = await call(PUT, {
      ...req('session=writer'),
      json: async () => body,
    } as unknown as Request)

    expect(response.status).toBe(204)
    expect(stored()).not.toEqual(before)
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
    expect(post.headers.get('location')).toBe('/')
    expect(createSession).toHaveBeenCalledWith('admin')

    const get = await call(methods.GET)
    const html = await get.text()
    expect(html).toContain("import Page from '/client/login.js'")
    expect(html).toContain('<link rel="stylesheet" href="/login/login.css" />')
  })

  test('/logout clears session and redirects to /login', async () => {
    const methods = routes['/logout'] as Record<string, unknown>
    const authed = req('session=token')
    const logoutGuarded = (routes['/map/new'] as Record<string, unknown>).GET
    expect((await call(logoutGuarded, authed)).status).toBe(200)

    for (const handler of [methods.GET, methods.POST]) {
      const res = await call(handler, authed)
      expect(res.status).toBe(303)
      expect(res.headers.get('location')).toBe('/login')
      expect((await call(logoutGuarded, authed)).status).toBe(404)
    }
  })
})
