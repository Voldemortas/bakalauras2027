import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import AdminPanel from 'src/routes/admin/AdminPanel.tsx'
import type {AdminUser} from 'src/routes/admin/getAdminParams.ts'

const seenAt = new Date(2026, 0, 5, 12, 30).getTime()
const users: AdminUser[] = [
  {username: 'admin', role: 'admin', lastSeenAt: seenAt},
  {
    username: 'jonas',
    role: 'editor',
    lastSeenAt: null,
  },
]

let container: HTMLDivElement
let root: Root
let requests: {url: string; method?: string; body?: unknown}[]

const respond = (response: () => Response) =>
  spyOn(globalThis, 'fetch').mockImplementation((async (
    url: string,
    init?: RequestInit
  ) => {
    requests.push({url, method: init?.method, body: init?.body})
    return response()
  }) as unknown as typeof fetch)

const rows = () => Array.from(container.querySelectorAll('tbody tr'))
const names = () => rows().map((row) => row.querySelector('th')!.textContent)
const alert = () => container.querySelector('[role="alert"]')?.textContent

async function create(username: string) {
  const input = container.querySelector('input')!
  const setValue = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )!.set!
  await act(async () => {
    setValue.call(input, username)
    input.dispatchEvent(new window.Event('input', {bubbles: true}))
  })
  await act(async () =>
    container
      .querySelector('form')!
      .dispatchEvent(
        new window.Event('submit', {bubbles: true, cancelable: true})
      )
  )
}

beforeEach(async () => {
  requests = []
  spyOn(window, 'confirm').mockReturnValue(true)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () =>
    root.render(<AdminPanel users={users} currentUsername="admin" />)
  )
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

describe('AdminPanel', () => {
  test('shows the role and last activity of every user', () => {
    expect(
      rows().map((row) =>
        Array.from(row.querySelectorAll('th, td'), (c) => c.textContent).slice(
          0,
          3
        )
      )
    ).toEqual([
      ['admin', 'Administratorius', new Date(seenAt).toLocaleString('lt-LT')],
      ['jonas', 'Redaktorius', 'Nėra sesijos'],
    ])
  })

  test('leaves maps to the map list', () => {
    expect(container.querySelector('thead')!.textContent).not.toContain(
      'Žemėlapiai'
    )
  })

  test('is titled as administration', () => {
    expect(container.querySelector('h1')!.textContent).toBe('Administravimas')
  })

  test('does not offer to delete yourself', () => {
    expect(rows()[0]!.querySelector('button')).toBeNull()
  })

  test('deletes a user once confirmed', async () => {
    respond(() => new Response(null, {status: 204}))

    await act(async () => rows()[1]!.querySelector('button')!.click())

    expect(requests).toEqual([
      {url: '/admin/users/jonas', method: 'DELETE', body: undefined},
    ])
    expect(names()).toEqual(['admin'])
  })

  test('creates a user, lists them and shows the password', async () => {
    respond(() =>
      Response.json({username: 'ona', password: 'slaptas123'}, {status: 201})
    )

    await create('ona')

    expect(requests).toEqual([
      {
        url: '/admin/users',
        method: 'POST',
        body: JSON.stringify({username: 'ona'}),
      },
    ])
    expect(names()).toEqual(['admin', 'jonas', 'ona'])
    expect(container.querySelector('[role="status"]')!.textContent).toContain(
      'slaptas123'
    )
    expect(
      Array.from(
        container.querySelectorAll('[role="status"] code'),
        (code) => code.textContent
      )
    ).toEqual(['ona', 'slaptas123'])
    expect(container.querySelector('input')!.value).toBe('')
  })

  test.each([
    ['ona', false],
    ['jonas', true],
  ])(
    'after deleting %s still shows the new password: %p',
    async (name, isShown) => {
      respond(() =>
        Response.json({username: 'ona', password: 'slaptas123'}, {status: 201})
      )
      await create('ona')
      respond(() => new Response(null, {status: 204}))
      const row = rows()[names().indexOf(name)]!

      await act(async () => row.querySelector('button')!.click())

      expect(names()).not.toContain(name)
      expect(container.textContent!.includes('slaptas123')).toBe(isShown)
    }
  )

  test('says why a user could not be created', async () => {
    respond(() =>
      Response.json({errors: ['Toks vartotojas jau yra.']}, {status: 400})
    )

    await create('jonas')

    expect(alert()).toBe('Nepavyko sukurti. Toks vartotojas jau yra.')
    expect(names()).toEqual(['admin', 'jonas'])
  })

  test('says when the server cannot be reached', async () => {
    spyOn(globalThis, 'fetch').mockImplementation((async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch)

    await create('ona')

    expect(alert()).toBe('Nepavyko sukurti.')
  })
})
