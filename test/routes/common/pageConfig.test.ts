import {describe, expect, test} from 'bun:test'
import {collectPages, isPageRouteHandler} from 'src/routes/common/pageConfig.ts'
import {renderReact} from 'src/routes/common/renderReact.tsx'
import type {Routes} from 'src/routes/types.ts'

const req = (headers: Record<string, string> = {}) =>
  new Request('http://localhost/', {headers})

describe('pageConfig', () => {
  test('isPageRouteHandler detects only handlers with page metadata', () => {
    expect(isPageRouteHandler(renderReact('src/a/A.tsx'))).toBe(true)
    expect(isPageRouteHandler(() => new Response())).toBe(false)
    expect(isPageRouteHandler(new Response())).toBe(false)
    expect(isPageRouteHandler(undefined)).toBe(false)
  })

  test('renderReact attaches page metadata without a global registry', () => {
    const guard = (req: Request) => req.headers.has('x-allow')
    const handler = renderReact('src/b/B.tsx', {
      jsPathname: 'custom-js',
      guard,
    })
    const routes: Routes = {'/': handler}
    expect(handler.page.guard).toBe(guard)
    expect(collectPages(routes)).toEqual([
      {component: 'src/b/B.tsx', jsPathname: 'custom-js', guard, css: []},
    ])
    expect(collectPages({})).toEqual([])
  })

  test('collectPages gathers pages from static, nested and function routes', () => {
    const guard = () => false
    const routes: Routes = {
      '/': renderReact('src/a/A.tsx'),
      '/secret': {
        GET: renderReact('src/b/B.tsx', {
          jsPathname: 'custom-js',
          guard,
        }),
        POST: () => new Response(),
      },
      '/ignored': new Response('ok'),
    }
    expect(collectPages(routes)).toHaveLength(2)
    expect(collectPages(routes)[0]?.jsPathname).toBe('a')
    expect(collectPages(routes)[1]).toEqual({
      component: 'src/b/B.tsx',
      jsPathname: 'custom-js',
      guard,
      css: [],
    })
  })

  test('collectPages rejects jsPathname reuse for a different component', () => {
    const routes: Routes = {
      '/one': renderReact('src/c/C.tsx', {jsPathname: 'shared-js'}),
      '/two': renderReact('src/d/D.tsx', {jsPathname: 'shared-js'}),
    }
    expect(() => collectPages(routes)).toThrow(
      'Duplicate jsPathname: shared-js'
    )
  })

  test('collectPages keeps the stylesheets of every route sharing a bundle', () => {
    const [entry] = collectPages({
      '/one': renderReact('src/g/G.tsx', {css: ['a.css', 'b.css']}),
      '/two': renderReact('src/g/G.tsx', {css: ['b.css', 'c.css']}),
    })
    expect(entry!.css).toEqual(['a.css', 'b.css', 'c.css'])
  })

  test('collectPages combines guards for a shared bundle with OR', async () => {
    const routes: Routes = {
      '/public': renderReact('src/e/E.tsx', {jsPathname: 'shared-bundle'}),
      '/private': renderReact('src/e/E.tsx', {
        jsPathname: 'shared-bundle',
        guard: (r) => r.headers.has('x-allow'),
      }),
    }
    const [entry] = collectPages(routes)
    expect(entry).toBeDefined()
    expect(await entry!.guard(req())).toBe(true)
    expect(await entry!.guard(req({'x-allow': '1'}))).toBe(true)
  })

  test('collectPages allows either guard when both routes are restricted', async () => {
    const routes: Routes = {
      '/admin': renderReact('src/f/F.tsx', {
        jsPathname: 'f',
        guard: (r) => r.headers.get('x-role') === 'admin',
      }),
      '/user': renderReact('src/f/F.tsx', {
        jsPathname: 'f',
        guard: (r) => r.headers.get('x-role') === 'editor',
      }),
    }
    const [entry] = collectPages(routes)
    expect(await entry!.guard(req({'x-role': 'admin'}))).toBe(true)
    expect(await entry!.guard(req({'x-role': 'editor'}))).toBe(true)
    expect(await entry!.guard(req({'x-role': 'guest'}))).toBe(false)
  })
})
