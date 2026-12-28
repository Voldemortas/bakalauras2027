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
    const handler = renderReact('src/routes/example/Example.tsx')
    const text = await (await handler(new Request('http://localhost/'))).text()
    expect(text).not.toContain('globalThis.params =')
    expect(text).toContain("import Page from '/client/example.js'")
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
    expect(deniedHtml).toContain('404 - NOT FOUND')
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

  test('resolves params callback per request', async () => {
    const handler = renderReact('src/routes/example/Example.tsx', {
      params: async (req) => ({header: req.headers.get('x-name') ?? 'none'}),
    })
    const res = await handler(
      new Request('http://localhost/', {headers: {'x-name': 'admin'}})
    )
    expect(await res.text()).toContain('globalThis.params = {"header":"admin"}')
  })
})

describe('error pages', () => {
  test('renderNotFound returns 404 html', async () => {
    const res = renderNotFound()
    expect(res.status).toBe(404)
    expect(await res.text()).toContain('404 - NOT FOUND')
  })

  test('renderInternalServerError returns 500 html', async () => {
    const res = renderInternalServerError()
    expect(res.status).toBe(500)
    expect(await res.text()).toContain('500 - INTERNAL SERVER ERROR')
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
      expect(html).toContain('href="/base/list" aria-current="page"')
      expect(await render().text()).toContain('Lankytojas')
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
    expect(await res.text()).toContain('Lankytojas')
    expect(log).toHaveBeenCalled()
    spy.mockRestore()
    log.mockRestore()
  })
})

describe('renderStatic', () => {
  test('renders NotFound', () => {
    const html = renderStatic(NotFound)
    expect(html).toContain('404 - NOT FOUND')
  })

  test('renders InternalServerError', () => {
    const html = renderStatic(InternalServerError)
    expect(html).toContain('500 - INTERNAL SERVER ERROR')
  })
})
