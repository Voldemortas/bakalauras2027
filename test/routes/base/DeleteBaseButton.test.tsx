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
import {DeleteBaseButton} from 'src/routes/base/DeleteBaseButton.tsx'

let container: HTMLDivElement
let root: Root
let requests: {url: string; method?: string}[]
let respond: () => Promise<Response>
let confirmed: boolean
let questions: string[]
let onDeleted: ReturnType<typeof mock>

const button = () => container.querySelector('button')!
const click = () => act(async () => button().click())
const alert = () => container.querySelector('[role="alert"]')?.textContent

beforeEach(async () => {
  requests = []
  questions = []
  confirmed = true
  respond = async () => new Response(null, {status: 204})
  onDeleted = mock()
  spyOn(window, 'confirm').mockImplementation((question) => {
    questions.push(question!)
    return confirmed
  })
  spyOn(globalThis, 'fetch').mockImplementation((async (
    url: string,
    init?: RequestInit
  ) => {
    requests.push({url, method: init?.method})
    return respond()
  }) as unknown as typeof fetch)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root.render(
      <DeleteBaseButton
        id="abc12345"
        name="Lietuva"
        userMapCount={3}
        onDeleted={onDeleted}
      />
    )
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

describe('DeleteBaseButton', () => {
  test('says how many user maps will be deleted too', async () => {
    confirmed = false
    await click()

    expect(questions).toEqual([
      'Ištrinti pagrindą „Lietuva“? Kartu bus ištrinta naudotojų žemėlapių: 3.',
    ])
    expect(requests).toEqual([])
    expect(onDeleted).not.toHaveBeenCalled()
  })

  test('deletes the base once confirmed', async () => {
    await click()

    expect(requests).toEqual([{url: '/base/abc12345', method: 'DELETE'}])
    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(alert()).toBeUndefined()
  })

  test('cannot be pressed again while deleting', async () => {
    respond = () => new Promise(() => {})
    await click()

    expect(button().disabled).toBe(true)
    expect(button().textContent).toBe('Trinama…')
  })

  test.each([
    async () => new Response('', {status: 500}),
    async () => {
      throw new TypeError('offline')
    },
  ])('says when deleting fails and allows retrying', async (fail) => {
    respond = fail
    await click()

    expect(alert()).toBe('Nepavyko ištrinti.')
    expect(button().disabled).toBe(false)
    expect(onDeleted).not.toHaveBeenCalled()

    respond = async () => new Response(null, {status: 204})
    await click()

    expect(alert()).toBeUndefined()
    expect(onDeleted).toHaveBeenCalledTimes(1)
  })
})
