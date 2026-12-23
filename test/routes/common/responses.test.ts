import {describe, expect, test} from 'bun:test'
import {
  cssResponse,
  fileResponse,
  htmlResponse,
  jsResponse,
  svgResponse,
} from 'src/routes/common/responses.ts'

describe('responses', () => {
  test('htmlResponse returns 200 with html content type', async () => {
    const res = htmlResponse('<p>hi</p>')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('text/html; charset=utf-8')
    expect(await res.text()).toBe('<p>hi</p>')
  })

  test('htmlResponse can set another status', async () => {
    const res = htmlResponse('x', 404)
    expect(res.status).toBe(404)
  })

  test('cssResponse serves the file with a css content type', async () => {
    const res = cssResponse('src/styles/main.css')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('text/css; charset=utf-8')
    expect((await res.text()).length).toBeGreaterThan(0)
  })

  test('jsResponse sets a javascript content type', async () => {
    const res = jsResponse('src/styles/main.css')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe(
      'text/javascript; charset=utf-8'
    )
  })

  test('svgResponse sets an svg content type', async () => {
    const res = svgResponse('geo/base.svg')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('image/svg+xml; charset=utf-8')
  })

  test('fileResponse accepts a custom content type', async () => {
    const res = fileResponse('src/styles/main.css', 'text/plain')
    expect(res.headers.get('Content-Type')).toBe('text/plain')
  })
})
