import {describe, expect, mock, test} from 'bun:test'
import {renderReact, renderStatic} from 'src/routes/common/renderReact.tsx'
import NotFound from 'src/routes/404/NotFound.tsx'
import InternalServerError from 'src/routes/500/InternalServerError.tsx'

const req = new Request('http://localhost/')

describe('renderReact', () => {
  test('awaits async getParams and injects the params script', async () => {
    const handler = renderReact('console.log(1)', async () => ({
      page: 'landing',
    }))
    const res = await handler(req)
    expect(res.status).toBe(200)
    const text = await res.text()
    expect(text).toContain('globalThis.params = {"page":"landing"}')
    expect(text).toContain('<script type="module">console.log(1)</script>')
  })

  test('supports sync getParams', async () => {
    const handler = renderReact('s', () => ({page: 'x'}))
    const res = await handler(req)
    const text = await res.text()
    expect(text).toContain('globalThis.params = {"page":"x"}')
  })

  test('omits the params script when getParams is not provided', async () => {
    const handler = renderReact('s')
    const res = await handler(req)
    const text = await res.text()
    expect(text).not.toContain('globalThis.params')
    expect(text).toContain('<script type="module">s</script>')
  })

  test('a failing getParams yields a 500 with InternalServerError', async () => {
    const errorMock = mock(() => {})
    const original = console.error
    console.error = errorMock as typeof console.error
    try {
      const getParams = mock(() => {
        throw new Error('boom')
      })
      const handler = renderReact('s', getParams)
      const res = await handler(req)
      expect(res.status).toBe(500)
      const text = await res.text()
      expect(text).toContain('500 - INTERNAL SERVER ERROR')
      expect(errorMock).toHaveBeenCalled()
      expect(getParams).toHaveBeenCalled()
    } finally {
      console.error = original
    }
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
