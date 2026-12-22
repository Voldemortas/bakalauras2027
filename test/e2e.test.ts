import {afterAll, beforeAll, expect, test} from 'bun:test'

const PORT = 4599

let proc: Bun.Subprocess | undefined

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}/`)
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
    env: {...process.env, port: String(PORT)},
    stdout: 'ignore',
    stderr: 'ignore',
  })
  await waitForServer()
})

afterAll(() => {
  proc?.kill()
})

test('GET / returns 200 with params, importmap and the inline client script', async () => {
  const res = await fetch(`http://localhost:${PORT}/`)
  expect(res.status).toBe(200)
  const html = await res.text()
  expect(html).toContain('importmap')
  expect(html).toContain('globalThis.params = {"page":"landing"}')
  expect(html).toContain('react-dom/client')
})

test('GET /example returns 200 with example params', async () => {
  const res = await fetch(`http://localhost:${PORT}/example`)
  expect(res.status).toBe(200)
  const html = await res.text()
  expect(html).toContain('globalThis.params = {"page":"example"')
  expect(html).toContain('"minutes":')
})

test('GET /nope returns 404 with the NotFound page', async () => {
  const res = await fetch(`http://localhost:${PORT}/nope`)
  expect(res.status).toBe(404)
  const html = await res.text()
  expect(html).toContain('404 - NOT FOUND')
})

test('GET /styles/main.css returns 200 with css content type', async () => {
  const res = await fetch(`http://localhost:${PORT}/styles/main.css`)
  expect(res.status).toBe(200)
  expect(res.headers.get('Content-Type')).toBe('text/css; charset=utf-8')
})

test('GET /upload returns 200 with upload params', async () => {
  const res = await fetch(`http://localhost:${PORT}/upload`)
  expect(res.status).toBe(200)
  const html = await res.text()
  expect(html).toContain('globalThis.params = {"page":"upload"}')
})
