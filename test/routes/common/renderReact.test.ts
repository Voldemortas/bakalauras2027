import {describe, expect, spyOn, test} from 'bun:test'
import NotFound from 'src/routes/404/NotFound.tsx'
import InternalServerError from 'src/routes/500/InternalServerError.tsx'
import {
  renderInternalServerError,
  renderNotFound,
  renderReact,
  renderStatic,
} from 'src/routes/common/renderReact.tsx'
import * as auth from 'src/routes/login/auth.ts'
import {NOT_FOUND_MESSAGE, SERVER_ERROR_MESSAGE} from 'test/errorMessages.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'

describe('renderReact', () => {
  test('renders html response with params and component hydration script', async () => {
    const handler = renderReact('src/routes/landing/Landing.tsx', {
      params: {param: "whatever and it's optional"},
    })
    expect(handler.page.component).toBe('src/routes/landing/Landing.tsx')
    expect(handler.page.jsPathname).toBe('landing')
    expect(handler.page.css).toEqual([])
    expect(handler.page.guard(new Request('http://localhost/'))).toBe(true)
    const res = await handler(new Request('http://localhost/'))
    expect(res.status).toBe(200)
    const text = await res.text()
    expect(text).toContain(
      'globalThis.params = {"param":"whatever and it\'s optional"}'
    )
    expect(text).toContain("import {createRoot} from 'react-dom/client'")
    expect(text).toContain("import {jsx} from 'react/jsx-runtime'")
    expect(text).toContain("import Page from '/client/landing.js'")
    expect(text).toContain(
      "createRoot(document.getElementById('root')).render(jsx(Page, globalThis.params ?? {}))"
    )
  })

  test('omits params script when options are not provided', async () => {
    const handler = renderReact('src/routes/map/MapList.tsx')
    const text = await (await handler(new Request('http://localhost/'))).text()
    expect(text).not.toContain('globalThis.params =')
    expect(text).toContain("import Page from '/client/maplist.js'")
  })

  test('accepts custom jsPathname and guard', async () => {
    const guard = (req: Request) => req.headers.has('x-allow')
    const handler = renderReact('src/routes/map/MapNew.tsx', {
      jsPathname: 'secret-bundle',
      guard,
    })
    expect(handler.page.jsPathname).toBe('secret-bundle')
    expect(handler.page.guard).toBe(guard)

    const denied = await handler(new Request('http://localhost/'))
    expect(denied.status).toBe(404)
    const deniedHtml = await denied.text()
    expect(deniedHtml).toContain(NOT_FOUND_MESSAGE)
    expect(deniedHtml).not.toContain('/client/secret-bundle.js')

    const allowed = await handler(
      new Request('http://localhost/', {headers: {'x-allow': '1'}})
    )
    expect(allowed.status).toBe(200)
    expect(await allowed.text()).toContain(
      "import Page from '/client/secret-bundle.js'"
    )
  })

  test('includes extra stylesheets from css option', async () => {
    const handler = renderReact('src/routes/login/Login.tsx', {
      css: ['src/routes/login/login.css'],
    })
    const html = await (await handler(new Request('http://localhost/'))).text()
    expect(html).toContain('<link rel="stylesheet" href="/login/login.css" />')
  })

  test('titles the page from its params', async () => {
    const handler = renderReact('src/routes/landing/Landing.tsx', {
      params: () => ({name: 'Tarmės'}),
      title: ({name}) => name,
    })
    const html = await (await handler(new Request('http://localhost/'))).text()
    expect(html).toContain('<title>Tarmės – Kalbinių žemėlapių sistema</title>')
  })

  test('resolves params callback per request', async () => {
    const handler = renderReact('src/routes/landing/Landing.tsx', {
      params: async (req) => ({header: req.headers.get('x-name') ?? 'none'}),
    })
    const res = await handler(
      new Request('http://localhost/', {headers: {'x-name': 'admin'}})
    )
    expect(await res.text()).toContain('globalThis.params = {"header":"admin"}')
  })
})

describe('error pages', () => {
  test.each([
    [renderNotFound, NOT_FOUND_MESSAGE],
    [renderInternalServerError, SERVER_ERROR_MESSAGE],
  ])('are titled, in Lithuanian and link home', async (render, name) => {
    const html = await render().text()
    expect(html).toContain(
      `<title>${name} – Kalbinių žemėlapių sistema</title>`
    )
    expect(html.match(/<title>/g)).toHaveLength(1)
    expect(html).toContain(`>${name}</h1>`)
    expect(html).toContain('<a href="/">Grįžti į pradžią</a>')
    expect(html).not.toMatch(/Better luck|Sadge/)
  })

  test('renderNotFound returns 404 html', async () => {
    const res = renderNotFound()
    expect(res.status).toBe(404)
    expect(await res.text()).toContain(NOT_FOUND_MESSAGE)
  })

  test('renderInternalServerError returns 500 html', async () => {
    const res = renderInternalServerError()
    expect(res.status).toBe(500)
    expect(await res.text()).toContain(SERVER_ERROR_MESSAGE)
  })
})

describe('layout', () => {
  const request = (path: string, cookie = '') =>
    ({
      url: `http://localhost${path}`,
      headers: new Headers(cookie ? {cookie} : {}),
    }) as unknown as Request

  test('passes the role of the viewer to pages', async () => {
    const restore = mockSessions({writer: 'editor'})
    const handler = renderReact('src/routes/landing/Landing.tsx')

    const visitor = await (await handler(request('/'))).text()
    expect(visitor).toContain('globalThis.viewer = {"role":null}')
    const editor = await (await handler(request('/', 'session=writer'))).text()
    expect(editor).toContain('globalThis.viewer = {"role":"editor"}')
    restore()
  })

  test('surrounds error pages with the layout of the viewer', async () => {
    const restore = mockSessions({boss: 'admin'})
    for (const render of [renderNotFound, renderInternalServerError]) {
      const html = await render(request('/base/x', 'session=boss')).text()
      expect(html).toContain('Administratorius')
      expect(html).toContain('href="/map/list" aria-current="true"')
      expect(await render().text()).toContain('Prisijungti')
    }
    restore()
  })

  test('renders error pages when the session cannot be read', async () => {
    const spy = spyOn(auth, 'getSessionFromRequest').mockImplementation(() => {
      throw new Error('no database')
    })
    const log = spyOn(console, 'error').mockImplementation(() => {})
    const res = renderInternalServerError(request('/'))
    expect(res.status).toBe(500)
    expect(await res.text()).toContain('Prisijungti')
    expect(log).toHaveBeenCalled()
    spy.mockRestore()
    log.mockRestore()
  })
})

describe('renderStatic', () => {
  test('renders NotFound', () => {
    const html = renderStatic(NotFound)
    expect(html).toContain(NOT_FOUND_MESSAGE)
  })

  test('renders InternalServerError', () => {
    const html = renderStatic(InternalServerError)
    expect(html).toContain(SERVER_ERROR_MESSAGE)
  })
})
