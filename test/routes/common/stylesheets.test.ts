import {describe, expect, test} from 'bun:test'
import {cssHref, MAIN_CSS} from 'src/routes/common/cssHref.ts'
import type {Guard} from 'src/routes/common/pageConfig.ts'
import {stylesheetRoutes} from 'src/routes/common/stylesheets.ts'
import type {BunRequest} from 'src/routes/types.ts'

const LOGIN_CSS = 'src/routes/login/login.css'

const entry = (jsPathname: string, css: string[], guard: Guard) => ({
  component: `src/${jsPathname}.tsx`,
  jsPathname,
  guard,
  css,
})

const allowing = (role: string) => (req: Request) =>
  req.headers.get('x-role') === role

const status = async (
  routes: ReturnType<typeof stylesheetRoutes>,
  href: string,
  role = ''
) => {
  const {GET} = routes[href] as {GET: (req: BunRequest) => Promise<Response>}
  const req = new Request('http://localhost/', {headers: {'x-role': role}})
  return (await GET(req as BunRequest)).status
}

describe('stylesheets', () => {
  test('cssHref derives the public address from the file path', () => {
    expect(cssHref('src/routes/base/base.css')).toBe('/base/base.css')
    expect(cssHref(MAIN_CSS)).toBe('/styles/main.css')
  })

  test('adds one route per stylesheet, including the main one', () => {
    const routes = stylesheetRoutes([
      entry('a', [LOGIN_CSS], () => true),
      entry('b', [LOGIN_CSS], () => true),
    ])
    expect(Object.keys(routes)).toEqual([
      '/styles/main.css',
      '/login/login.css',
    ])
  })

  test('serves a stylesheet if any page using it lets the request through', async () => {
    const routes = stylesheetRoutes([
      entry('a', [LOGIN_CSS], allowing('admin')),
      entry('b', [LOGIN_CSS], allowing('editor')),
    ])
    expect(await status(routes, '/login/login.css', 'admin')).toBe(200)
    expect(await status(routes, '/login/login.css', 'editor')).toBe(200)
    expect(await status(routes, '/login/login.css', 'guest')).toBe(404)
  })

  test('always serves the main stylesheet', async () => {
    const routes = stylesheetRoutes([entry('a', [], () => false)])
    expect(await status(routes, '/styles/main.css')).toBe(200)
  })
})
