import {afterEach, describe, expect, test} from 'bun:test'
import {renderToStaticMarkup} from 'react-dom/server'
import {Layout, withLayout} from 'src/routes/common/Layout.tsx'
import type {Role} from 'src/routes/login/auth.ts'

function render(role: Role | null, path = '/') {
  const root = document.createElement('div')
  root.innerHTML = renderToStaticMarkup(
    <Layout role={role} path={path}>
      <main>content</main>
    </Layout>
  )
  return root
}

const links = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('nav a'), (a) => [
    a.textContent,
    a.getAttribute('href'),
  ])

const current = (root: HTMLElement) =>
  Array.from(
    root.querySelectorAll('[aria-current="page"]'),
    (a) => a.textContent
  )

afterEach(() => {
  delete (globalThis as {viewer?: unknown}).viewer
})

describe('Layout', () => {
  test('surrounds the page with the header and the footer', () => {
    const root = render(null)
    expect(root.querySelector('header')!.textContent).toContain(
      'Kalbinių žemėlapių sistema'
    )
    expect(root.querySelector('main')!.textContent).toBe('content')
  })

  test('shows the author and the address of the page in the footer', () => {
    const texts = Array.from(
      render(null, '/map/abc/edit').querySelectorAll('footer p'),
      (p) => p.textContent
    )
    expect(texts).toEqual(['Andrius Simanaitis © 2027', '/map/abc/edit'])
  })

  test('offers visitors to sign in', () => {
    const root = render(null)
    expect(root.querySelector('.site-header__role')!.textContent).toBe(
      'Lankytojas'
    )
    expect(root.querySelector('a[href="/login"]')!.textContent).toBe(
      'Prisijungti'
    )
    expect(root.querySelector('form')).toBeNull()
    expect(links(root)).toEqual([
      ['Žemėlapiai', '/'],
      ['Persidengimai', '/group'],
    ])
  })

  test('lets editors sign out and open the map list', () => {
    const root = render('editor')
    expect(root.querySelector('.site-header__role')!.textContent).toBe(
      'Redaktorius'
    )
    const form = root.querySelector('form')!
    expect(form.getAttribute('action')).toBe('/logout')
    expect(form.getAttribute('method')).toBe('post')
    expect(form.textContent).toBe('Atsijungti')
    expect(root.querySelector('a[href="/login"]')).toBeNull()
    expect(links(root)).toEqual([
      ['Žemėlapiai', '/map/list'],
      ['Persidengimai', '/group'],
    ])
  })

  test('links admins to the map bases too', () => {
    const root = render('admin')
    expect(root.querySelector('.site-header__role')!.textContent).toBe(
      'Administratorius'
    )
    expect(links(root)).toEqual([
      ['Žemėlapiai', '/map/list'],
      ['Persidengimai', '/group'],
      ['Pagrindai', '/base/list'],
    ])
  })

  test('marks the section of the current address', () => {
    for (const path of ['/', '/map/list', '/map/abc/edit']) {
      expect(current(render('admin', path))).toEqual(['Žemėlapiai'])
    }
    for (const path of ['/group', '/group/a,b/all/embedded.html']) {
      expect(current(render('admin', path))).toEqual(['Persidengimai'])
    }
    expect(current(render('admin', '/base/new'))).toEqual(['Pagrindai'])
    expect(current(render('admin', '/login'))).toEqual([])
  })
})

describe('withLayout', () => {
  test('wraps a page using the viewer and the address of the browser', () => {
    ;(globalThis as {viewer?: unknown}).viewer = {role: 'editor'}
    const Page = withLayout(({name}: {name: string}) => <main>{name}</main>)
    const html = renderToStaticMarkup(<Page name="labas" />)
    expect(html).toContain('<main>labas</main>')
    expect(html).toContain('Redaktorius')
  })

  test('treats a missing viewer as a visitor', () => {
    const Page = withLayout(() => <main />)
    expect(renderToStaticMarkup(<Page />)).toContain('Lankytojas')
  })
})
