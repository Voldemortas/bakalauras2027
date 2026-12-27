import {describe, expect, test} from 'bun:test'
import {clientBundle} from 'src/routes/common/clientBundle.ts'
import type {BunRequest} from 'src/routes/types.ts'

const req = (file?: string, headers: Record<string, string> = {}) =>
  ({
    params: file === undefined ? {} : {file},
    headers: new Headers(headers),
  }) as unknown as BunRequest

const handler = clientBundle([
  {
    component: 'src/routes/landing/Landing.tsx',
    jsPathname: 'landing',
    guard: (r) => r.headers.has('x-allow'),
    css: [],
  },
])

describe('clientBundle', () => {
  test('serves the bundle when the page guard passes', async () => {
    const res = await handler(req('landing.js', {'x-allow': '1'}))
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe(
      'text/javascript; charset=utf-8'
    )
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  })

  test('returns 404 when guarded, unknown or unnamed', async () => {
    for (const request of [
      req('landing.js'),
      req('nope.js', {'x-allow': '1'}),
      req(undefined, {'x-allow': '1'}),
    ]) {
      expect((await handler(request)).status).toBe(404)
    }
  })
})
