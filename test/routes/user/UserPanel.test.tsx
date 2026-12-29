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
import UserPanel from 'src/routes/user/UserPanel.tsx'

let container: HTMLDivElement
let root: Root
let requests: {url: string; method?: string; body: unknown}[]
let respond: () => Promise<Response>

const field = (label: string) =>
  Array.from(container.querySelectorAll('label'))
    .find((l) => l.textContent?.startsWith(label))!
    .querySelector('input')!
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (b) => b.textContent === text
  )!
const click = (text: string) => act(async () => button(text).click())
const alert = () => container.querySelector('[role="alert"]')?.textContent
const status = () => container.querySelector('[role="status"]')?.textContent

async function type(label: string, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set
  await act(async () => {
    setter?.call(field(label), value)
    field(label).dispatchEvent(new Event('input', {bubbles: true}))
  })
}

async function fillPasswords(repeated = 'naujas-slaptas') {
  await type('Dabartinis slaptažodis', 'senas')
  await type('Naujas slaptažodis', 'naujas-slaptas')
  await type('Pakartok naują slaptažodį', repeated)
}

const passwords = () =>
  [
    'Dabartinis slaptažodis',
    'Naujas slaptažodis',
    'Pakartok naują slaptažodį',
  ].map((label) => field(label).value)

beforeEach(async () => {
  requests = []
  respond = async () => new Response(null, {status: 204})
  spyOn(globalThis, 'fetch').mockImplementation((async (
    url: string,
    init?: RequestInit
  ) => {
    requests.push({
      url,
      method: init?.method,
      body: JSON.parse(init?.body as string),
    })
    return respond()
  }) as unknown as typeof fetch)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root.render(<UserPanel username="vardenis" disclosedInfo="Vardenis, VU" />)
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

describe('UserPanel', () => {
  test('shows who is signed in and their disclosed info', () => {
    expect(container.textContent).toContain('vardenis')
    expect(field('Vieša informacija').value).toBe('Vardenis, VU')
  })

  test('saves the disclosed info until it is changed again', async () => {
    await type('Vieša informacija', 'Kitas')
    await click('Išsaugoti')

    expect(requests).toEqual([
      {url: '/user/info', method: 'PUT', body: {disclosedInfo: 'Kitas'}},
    ])
    expect(status()).toBe('Išsaugota.')

    await type('Vieša informacija', 'Trečias')
    expect(status()).toBeUndefined()
  })

  test('changes the password and empties the fields', async () => {
    await fillPasswords()
    await click('Keisti slaptažodį')

    expect(requests).toEqual([
      {
        url: '/user/password',
        method: 'PUT',
        body: {currentPassword: 'senas', newPassword: 'naujas-slaptas'},
      },
    ])
    expect(status()).toBe('Slaptažodis pakeistas.')
    expect(passwords()).toEqual(['', '', ''])
  })

  test('sends nothing when the repeated password differs', async () => {
    await fillPasswords('naujas-slaptaz')
    await click('Keisti slaptažodį')

    expect(requests).toEqual([])
    expect(alert()).toBe('Slaptažodžiai nesutampa.')

    await type('Pakartok naują slaptažodį', 'naujas-slaptas')
    expect(alert()).toBeUndefined()
  })

  test('sends nothing when the new password is too short', async () => {
    await type('Dabartinis slaptažodis', 'senas')
    await type('Naujas slaptažodis', '1234567')
    await type('Pakartok naują slaptažodį', '1234567')
    await click('Keisti slaptažodį')

    expect(requests).toEqual([])
    expect(alert()).toBe('Naują slaptažodį turi sudaryti bent 8 simboliai.')
  })

  test('cannot be submitted again while saving', async () => {
    respond = () => new Promise(() => {})
    await click('Išsaugoti')

    expect(button('Saugoma…').disabled).toBe(true)
  })

  test.each([
    [
      async () => Response.json({errors: ['Blogai.']}, {status: 400}),
      'Nepavyko išsaugoti. Blogai.',
    ],
    [async () => new Response('<html>', {status: 500}), 'Nepavyko išsaugoti.'],
    [
      async () => {
        throw new TypeError('offline')
      },
      'Nepavyko išsaugoti.',
    ],
  ])('says when saving fails and keeps the input', async (fail, message) => {
    respond = fail
    await fillPasswords()
    await click('Keisti slaptažodį')

    expect(alert()).toBe(message)
    expect(passwords()).toEqual(['senas', 'naujas-slaptas', 'naujas-slaptas'])
    expect(button('Keisti slaptažodį').disabled).toBe(false)
  })
})
