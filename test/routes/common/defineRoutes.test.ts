import {describe, expect, mock, test} from 'bun:test'
import {defineRoutes, safe} from 'src/routes/common/defineRoutes.ts'
import {isPageRouteHandler} from 'src/routes/common/pageConfig.ts'
import {renderReact} from 'src/routes/common/renderReact.tsx'
import type {BunRequest} from 'src/routes/types.ts'
import {SERVER_ERROR_MESSAGE} from 'test/errorMessages.ts'

const req = new Request('http://localhost/') as BunRequest

describe('defineRoutes', () => {
  test('preserves page metadata on wrapped handlers', () => {
    const page = renderReact('src/routes/landing/Landing.tsx', {
      jsPathname: 'custom-landing',
    })
    const routes = defineRoutes({'/': page})
    expect(isPageRouteHandler(routes['/'])).toBe(true)
    expect((routes['/'] as typeof page).page.jsPathname).toBe('custom-landing')
  })

  test('wraps handlers and returns 500 on thrown errors', async () => {
    const errorMock = mock(() => {})
    const original = console.error
    console.error = errorMock as typeof console.error
    try {
      const routes = defineRoutes({
        '/boom': () => {
          throw new Error('boom')
        },
      })
      const handler = routes['/boom'] as (req: Request) => Promise<Response>
      const res = await handler(req)
      expect(res.status).toBe(500)
      expect(await res.text()).toContain(SERVER_ERROR_MESSAGE)
      expect(errorMock).toHaveBeenCalled()
    } finally {
      console.error = original
    }
  })

  test('safe turns async guard errors into 500', async () => {
    const errorMock = mock(() => {})
    const original = console.error
    console.error = errorMock as typeof console.error
    try {
      const handler = safe(async () => {
        throw new Error('guard failed')
      })
      const res = await handler(req)
      expect(res.status).toBe(500)
      expect(await res.text()).toContain(SERVER_ERROR_MESSAGE)
      expect(errorMock).toHaveBeenCalled()
    } finally {
      console.error = original
    }
  })

  test('clones static Response values for each request', async () => {
    const routes = defineRoutes({
      '/static': new Response('ok'),
      '/api': {
        GET: new Response('ok'),
        POST: async () => new Response('created', {status: 201}),
      },
    })

    const staticHandler = routes['/static'] as (
      req: Request
    ) => Promise<Response>
    expect(await (await staticHandler(req)).text()).toBe('ok')
    expect(await (await staticHandler(req)).text()).toBe('ok')

    const methods = routes['/api'] as Record<
      string,
      (req: Request) => Promise<Response>
    >
    expect(await (await methods.GET!(req)).text()).toBe('ok')
    expect(await (await methods.GET!(req)).text()).toBe('ok')
    const res = await methods.POST!(req)
    expect(res.status).toBe(201)
    expect(await res.text()).toBe('created')
  })
})
