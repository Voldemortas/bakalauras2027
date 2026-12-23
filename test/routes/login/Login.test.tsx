import {describe, expect, test} from 'bun:test'
import {renderToStaticMarkup} from 'react-dom/server'
import Login from 'src/routes/login/Login.tsx'

describe('Login', () => {
  test('renders login form', () => {
    const html = renderToStaticMarkup(<Login />)
    expect(html).toContain('Prisijungimas')
    expect(html).toContain('Vartotojo vardas')
    expect(html).toContain('Slaptažodis')
    expect(html).toContain('action="/login"')
    expect(html).toContain('method="post"')
  })
})
