import {afterAll, beforeAll, expect, test} from 'bun:test'
import {NOT_FOUND_MESSAGE} from 'test/errorMessages.ts'
import {draft} from 'test/routes/base/draft.ts'
import {map} from 'test/routes/map/map.ts'

const PORT = 4599
const BASE = `http://localhost:${PORT}`

const dbDir = (await Bun.$`mktemp -d`.text()).trim()
const dbPath = `${dbDir}/database.db`

const serverEnv = {
  ...process.env,
  port: String(PORT),
  dbPath,
  ADMIN_USERNAME: 'admin',
  ADMIN_PASSWORD: 'admin',
}

let proc: Bun.Subprocess | undefined

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`${BASE}/`)
      if (res.ok) return
    } catch {
      // Server may not be ready yet; retry until timeout.
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error('server did not start')
}

beforeAll(async () => {
  proc = Bun.spawn(['bun', 'src/server.ts'], {
    env: serverEnv,
    stdout: 'ignore',
    stderr: 'ignore',
  })
  await waitForServer()
}, 15000)

afterAll(async () => {
  proc?.kill()
  await Bun.$`rm -rf ${dbDir}`
})

test('server start creates the database', async () => {
  expect(await Bun.file(dbPath).exists()).toBe(true)
})

test('server does not start without an admin or admin variables', async () => {
  const failing = Bun.spawn(['bun', 'src/server.ts'], {
    env: {
      ...serverEnv,
      port: String(PORT + 1),
      dbPath: `${dbDir}/no-admin.db`,
      ADMIN_PASSWORD: '',
    },
    stdout: 'ignore',
    stderr: 'pipe',
  })

  expect(await failing.exited).toBe(1)
  expect(await new Response(failing.stderr).text()).toContain('.env')
})

test('GET / returns 200 with importmap and the inline client script', async () => {
  const res = await fetch(`${BASE}/`)
  expect(res.status).toBe(200)
  const html = await res.text()
  expect(html).toContain('importmap')
  expect(html).toContain("import Page from '/client/landing.js'")
  expect(html).toContain('react-dom/client')
})

test('GET /nope returns 404 with the NotFound page', async () => {
  const res = await fetch(`${BASE}/nope`)
  expect(res.status).toBe(404)
  const html = await res.text()
  expect(html).toContain(NOT_FOUND_MESSAGE)
})

test('GET /styles/main.css returns 200 with css content type', async () => {
  const res = await fetch(`${BASE}/styles/main.css`)
  expect(res.status).toBe(200)
  expect(res.headers.get('Content-Type')).toBe('text/css; charset=utf-8')
})

test('GET /login links and serves its own stylesheet', async () => {
  const page = await fetch(`${BASE}/login`)
  expect(page.status).toBe(200)
  expect(await page.text()).toContain(
    '<link rel="stylesheet" href="/login/login.css" />'
  )

  const css = await fetch(`${BASE}/login/login.css`)
  expect(css.status).toBe(200)
  expect(css.headers.get('Content-Type')).toBe('text/css; charset=utf-8')
  expect(await css.text()).toContain('.login__card')
})

test('public client bundle is served without session', async () => {
  const res = await fetch(`${BASE}/client/landing.js`)
  expect(res.status).toBe(200)
  expect(res.headers.get('Content-Type')).toBe('text/javascript; charset=utf-8')
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
})

test('guarded map page and its client bundle return 404 without session', async () => {
  const page = await fetch(`${BASE}/map/new`)
  expect(page.status).toBe(404)
  expect(await page.text()).toContain(NOT_FOUND_MESSAGE)

  const script = await fetch(`${BASE}/client/mapnew.js`)
  expect(script.status).toBe(404)
  expect(await script.text()).toContain(NOT_FOUND_MESSAGE)

  const unknown = await fetch(`${BASE}/client/nope.js`)
  expect(unknown.status).toBe(404)
})

test('POST /login sets session cookie and unlocks guarded page and bundle', async () => {
  const wrong = await fetch(`${BASE}/login`, {
    method: 'POST',
    body: new URLSearchParams({username: 'admin', password: 'wrong'}),
    redirect: 'manual',
  })
  expect(wrong.status).toBe(401)
  expect(wrong.headers.get('location')).toBeNull()
  expect(wrong.headers.get('set-cookie')).toBeNull()
  const failedPage = await wrong.text()
  expect(failedPage).toContain('globalThis.params = {"failed":true}')
  expect(failedPage).toContain("import Page from '/client/login.js'")
  expect(failedPage).toContain('href="/login/login.css"')
  expect(failedPage).toContain(
    '<title>Prisijungimas – Kalbinių žemėlapių sistema</title>'
  )

  const login = await fetch(`${BASE}/login`, {
    method: 'POST',
    body: new URLSearchParams({username: 'admin', password: 'admin'}),
    redirect: 'manual',
  })
  expect(login.status).toBe(303)
  expect(login.headers.get('location')).toBe('/')
  const setCookie = login.headers.get('set-cookie') ?? ''
  expect(setCookie).toContain('HttpOnly')
  const cookie = setCookie.split(';')[0]!
  expect(cookie).toContain('session=')

  const page = await fetch(`${BASE}/map/new`, {headers: {cookie}})
  expect(page.status).toBe(200)
  const html = await page.text()
  expect(html).toContain("import Page from '/client/mapnew.js'")
  expect(html).toContain('<link rel="stylesheet" href="/map/map.css" />')

  const mapCss = await fetch(`${BASE}/map/map.css`, {
    headers: {cookie},
  })
  expect(mapCss.status).toBe(200)
  expect(mapCss.headers.get('Content-Type')).toBe('text/css; charset=utf-8')

  expect(html).toContain('<link rel="stylesheet" href="/common/zoom.css" />')
  const zoomCss = await fetch(`${BASE}/common/zoom.css`, {headers: {cookie}})
  expect(zoomCss.status).toBe(200)
  expect(zoomCss.headers.get('Content-Type')).toBe('text/css; charset=utf-8')

  const script = await fetch(`${BASE}/client/mapnew.js`, {headers: {cookie}})
  expect(script.status).toBe(200)
  expect(script.headers.get('Content-Type')).toBe(
    'text/javascript; charset=utf-8'
  )
  expect(script.headers.get('Cache-Control')).toBe('private, no-store')

  const basePage = await fetch(`${BASE}/base/new`, {headers: {cookie}})
  expect(basePage.status).toBe(200)
  const baseCss = await fetch(`${BASE}/base/base.css`, {headers: {cookie}})
  expect(baseCss.headers.get('Content-Type')).toBe('text/css; charset=utf-8')
  const baseScript = await fetch(`${BASE}/client/basenew.js`, {
    headers: {cookie},
  })
  expect(baseScript.status).toBe(200)
  expect((await fetch(`${BASE}/base/new`)).status).toBe(404)
  expect((await fetch(`${BASE}/client/basenew.js`)).status).toBe(404)

  const listPage = await fetch(`${BASE}/base/list`, {headers: {cookie}})
  expect(listPage.status).toBe(200)
  const listScript = await fetch(`${BASE}/client/baselist.js`, {
    headers: {cookie},
  })
  expect(listScript.status).toBe(200)
  expect((await fetch(`${BASE}/base/list`)).status).toBe(404)
  expect((await fetch(`${BASE}/client/baselist.js`)).status).toBe(404)

  const adminPage = await fetch(`${BASE}/admin`, {headers: {cookie}})
  expect(adminPage.status).toBe(200)
  const adminScript = await fetch(`${BASE}/client/adminpanel.js`, {
    headers: {cookie},
  })
  expect(adminScript.status).toBe(200)
  expect((await fetch(`${BASE}/admin`)).status).toBe(404)
  expect((await fetch(`${BASE}/client/adminpanel.js`)).status).toBe(404)

  const newUser = await fetch(`${BASE}/admin/users`, {
    method: 'POST',
    headers: {cookie},
    body: JSON.stringify({username: 'Žygimantas'}),
  })
  expect(newUser.status).toBe(201)
  const removedUser = await fetch(
    `${BASE}/admin/users/${encodeURIComponent('Žygimantas')}`,
    {method: 'DELETE', headers: {cookie}}
  )
  expect(removedUser.status).toBe(204)

  const mapList = await fetch(`${BASE}/map/list`, {headers: {cookie}})
  expect(mapList.status).toBe(200)
  const listCss = await fetch(`${BASE}/common/list.css`, {headers: {cookie}})
  expect(listCss.status).toBe(200)
  const mapListScript = await fetch(`${BASE}/client/maplist.js`, {
    headers: {cookie},
  })
  expect(mapListScript.status).toBe(200)
  expect((await fetch(`${BASE}/map/list`)).status).toBe(404)
  expect((await fetch(`${BASE}/client/maplist.js`)).status).toBe(404)

  const svgUrl = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>'
  )}`
  const body = JSON.stringify({...draft, svgUrl})
  const anonymous = await fetch(`${BASE}/base/new`, {method: 'POST', body})
  expect(anonymous.status).toBe(404)
  const saved = await fetch(`${BASE}/base/new`, {
    method: 'POST',
    headers: {cookie},
    body,
  })
  expect(saved.status).toBe(201)

  const {id} = (await saved.json()) as {id: string}
  const preview = await fetch(`${BASE}/base/${id}`, {headers: {cookie}})
  expect(preview.status).toBe(200)
  const previewScript = await fetch(`${BASE}/client/basepreview.js`, {
    headers: {cookie},
  })
  expect(previewScript.status).toBe(200)
  expect((await fetch(`${BASE}/base/${id}`)).status).toBe(404)

  const mapBody = JSON.stringify({
    ...map,
    baseId: id,
    legends: [{label: 'A', color: '#000000', regions: []}],
  })
  const anonymousMap = await fetch(`${BASE}/map/new`, {
    method: 'POST',
    body: mapBody,
  })
  expect(anonymousMap.status).toBe(404)
  const savedMap = await fetch(`${BASE}/map/new`, {
    method: 'POST',
    headers: {cookie},
    body: mapBody,
  })
  expect(savedMap.status).toBe(201)

  const {id: mapId} = (await savedMap.json()) as {id: string}
  const edit = await fetch(`${BASE}/map/${mapId}/edit`, {headers: {cookie}})
  expect(edit.status).toBe(200)
  const editScript = await fetch(`${BASE}/client/mapedit.js`, {
    headers: {cookie},
  })
  expect(editScript.status).toBe(200)
  expect((await fetch(`${BASE}/map/${mapId}/edit`)).status).toBe(404)
  const copyUrl = `${BASE}/map/${mapId}/copy`
  const copy = await fetch(copyUrl, {headers: {cookie}})
  expect(copy.status).toBe(200)
  expect(await copy.text()).toContain('"copy":{')
  expect((await fetch(copyUrl)).status).toBe(404)
  const missing = await fetch(`${BASE}/map/nope/copy`, {headers: {cookie}})
  expect(missing.status).toBe(404)
  const updated = await fetch(`${BASE}/map/${mapId}`, {
    method: 'PUT',
    headers: {cookie},
    body: mapBody,
  })
  expect(updated.status).toBe(204)

  const mapPage = await fetch(`${BASE}/map/${mapId}`)
  expect(mapPage.status).toBe(200)
  expect(await mapPage.text()).toContain(
    "import Page from '/client/landing.js'"
  )
  expect((await fetch(`${BASE}/client/landing.js`)).status).toBe(200)
  expect((await fetch(`${BASE}/map/${mapId}/view`)).status).toBe(404)
  const mapData = await fetch(`${BASE}/map/${mapId}/json`)
  expect(mapData.status).toBe(200)
  expect(await mapData.json()).toHaveProperty('base.svgUrl')
  const artifact = await fetch(`${BASE}/map/${mapId}/svg`)
  expect(artifact.status).toBe(200)
  expect(artifact.headers.get('Content-Type')).toBe(
    'image/svg+xml; charset=utf-8'
  )
  expect((await fetch(`${BASE}/map/nope/svg`)).status).toBe(404)
  expect((await fetch(`${BASE}/map/nope/json`)).status).toBe(404)
  const embedded = await fetch(`${BASE}/map/${mapId}/embedded`)
  expect(embedded.status).toBe(200)
  expect(await embedded.text()).toContain(
    "import Page from '/client/mapembedded.js'"
  )
  const embeddedScript = await fetch(`${BASE}/client/mapembedded.js`)
  expect(await embeddedScript.text()).not.toContain('site-header')
  expect((await fetch(`${BASE}/map/nope/embedded`)).status).toBe(404)
  const group = `${BASE}/overlay/${mapId}`
  expect((await fetch(`${BASE}/group`)).status).toBe(200)
  expect((await fetch(`${BASE}/client/groups.js`)).status).toBe(200)
  expect((await fetch(`${BASE}/group/group.css`)).status).toBe(200)
  const groupData = await fetch(`${group}/json`)
  expect(await groupData.json()).toHaveProperty('combos')
  const groupSvg = await fetch(`${group}/svg`)
  expect(groupSvg.headers.get('Content-Type')).toBe(
    'image/svg+xml; charset=utf-8'
  )
  const groupEmbedded = await fetch(`${group}/embedded`)
  expect(await groupEmbedded.text()).toContain(
    "import Page from '/client/groupembedded.js'"
  )
  expect((await fetch(`${BASE}/client/groupembedded.js`)).status).toBe(200)
  expect((await fetch(`${BASE}/overlay/nope/embedded`)).status).toBe(404)
  const groupView = await fetch(group)
  expect(await groupView.text()).toContain(
    "import Page from '/client/groupview.js'"
  )
  expect((await fetch(`${BASE}/client/groupview.js`)).status).toBe(200)
  const similarity = await fetch(`${BASE}/similarity/${mapId}/json`)
  const {base} = (await similarity.json()) as {
    base: {regions: {id: string}[]}
  }
  const region = `${BASE}/similarity/${mapId}/${base.regions[0]!.id}`
  expect(await (await fetch(`${region}/json`)).json()).toHaveProperty('scores')
  const regionSvg = await fetch(`${region}/svg`)
  expect(regionSvg.headers.get('Content-Type')).toBe(
    'image/svg+xml; charset=utf-8'
  )
  const regionEmbedded = await fetch(`${region}/embedded`)
  expect(await regionEmbedded.text()).toContain(
    "import Page from '/client/regionembedded.js'"
  )
  expect((await fetch(`${BASE}/client/regionembedded.js`)).status).toBe(200)
  expect((await fetch(`${BASE}/similarity/${mapId}/nope/json`)).status).toBe(
    404
  )
  const linked = await fetch(`${BASE}/map/${mapId}/${base.regions[0]!.id}`)
  expect(await linked.text()).toContain('"region":')
  const regionView = await fetch(region)
  expect(await regionView.text()).toContain(
    "import Page from '/client/regionview.js'"
  )
  expect((await fetch(`${BASE}/client/regionview.js`)).status).toBe(200)
  for (const old of [
    `group/${mapId}/all`,
    `group/${mapId}/all/json`,
    `group/${mapId}/all/embedded`,
    `group/${mapId}/${base.regions[0]!.id}`,
  ]) {
    expect((await fetch(`${BASE}/${old}`)).status).toBe(200)
  }
  const home = await fetch(`${BASE}/`)
  expect(await home.text()).toContain(mapId)
  expect((await fetch(`${BASE}/landing/landing.css`)).status).toBe(200)
  expect((await fetch(`${BASE}/map/nope`)).status).toBe(404)

  const remove = (headers: Record<string, string> = {}) =>
    fetch(`${BASE}/map/${mapId}`, {method: 'DELETE', headers})
  expect((await remove()).status).toBe(404)
  expect((await remove({cookie})).status).toBe(204)
  expect((await remove({cookie})).status).toBe(404)

  const loginPage = await fetch(`${BASE}/login`, {headers: {cookie}})
  expect(loginPage.status).toBe(200)
  expect(await loginPage.text()).toContain(
    "import Page from '/client/login.js'"
  )

  const logout = await fetch(`${BASE}/logout`, {
    headers: {cookie},
    redirect: 'manual',
  })
  expect(logout.status).toBe(303)
  expect(logout.headers.get('location')).toBe('/login')
  expect(logout.headers.get('set-cookie')).toContain('Max-Age=0')

  const afterLogout = await fetch(`${BASE}/map/new`, {headers: {cookie}})
  expect(afterLogout.status).toBe(404)
  const afterLogoutScript = await fetch(`${BASE}/client/mapnew.js`, {
    headers: {cookie},
  })
  expect(afterLogoutScript.status).toBe(404)
})

test('pages and error pages come with the layout', async () => {
  const login = await fetch(`${BASE}/login`, {
    method: 'POST',
    body: new URLSearchParams({username: 'admin', password: 'admin'}),
    redirect: 'manual',
  })
  const cookie = login.headers.get('set-cookie')!.split(';')[0]!

  const page = await fetch(`${BASE}/`, {headers: {cookie}})
  expect(await page.text()).toContain('globalThis.viewer = {"role":"admin"}')
  const bundle = await fetch(`${BASE}/client/landing.js`)
  expect(await bundle.text()).toContain('site-header')

  const missing = await fetch(`${BASE}/nope`, {headers: {cookie}})
  expect(await missing.text()).toContain('Administratorius')
})

test('a trailing slash address is redirected with 301', async () => {
  for (const [from, to] of [
    ['/map/new/', '/map/new'],
    ['/map/list/', '/map/list'],
    ['/map/abc/edit/', '/map/abc/edit'],
    ['/base/list/', '/base/list'],
    ['/base/new/', '/base/new'],
    ['/base/abc/', '/base/abc'],
    ['/base/abc/edit/', '/base/abc/edit'],
    ['/login/', '/login'],
    ['/login///', '/login'],
  ]) {
    const res = await fetch(`${BASE}${from}`, {redirect: 'manual'})
    expect(res.status).toBe(301)
    expect(res.headers.get('location')).toBe(`${BASE}${to}`)
  }
})

test('an unknown address without a trailing slash is not redirected', async () => {
  const res = await fetch(`${BASE}/nope`, {redirect: 'manual'})
  expect(res.status).toBe(404)
  expect(res.headers.get('location')).toBeNull()
})

test('the trailing slash redirect keeps the query string', async () => {
  for (const [from, to] of [
    ['/map/new/?a=1', '/map/new?a=1'],
    ['/map/new/?next=/', '/map/new?next=/'],
  ]) {
    const res = await fetch(`${BASE}${from}`, {redirect: 'manual'})
    expect(res.status).toBe(301)
    expect(res.headers.get('location')).toBe(`${BASE}${to}`)
  }
})

test('a slash at the end of the query string does not redirect', async () => {
  const res = await fetch(`${BASE}/nope?x=/`, {redirect: 'manual'})
  expect(res.status).toBe(404)
})

test('stylesheets follow the guards of the pages using them', async () => {
  for (const [href, expected] of [
    ['/styles/main.css', 200],
    ['/login/login.css', 200],
    ['/common/zoom.css', 200],
    ['/map/map.css', 200],
    ['/base/base.css', 404],
    ['/common/list.css', 404],
  ] as const) {
    expect((await fetch(`${BASE}${href}`)).status).toBe(expected)
  }
})
