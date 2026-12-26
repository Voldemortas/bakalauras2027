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
import BaseEdit from 'src/routes/base/BaseEdit.tsx'
import {draft} from 'test/routes/base/draft.ts'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>`

let container: HTMLDivElement
let root: Root

const click = (text: string) =>
  act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((b) => b.textContent === text)!
      .click()
  )
const values = (selector: string) =>
  Array.from(
    container.querySelectorAll<HTMLInputElement>(selector),
    (input) => input.value
  )

beforeEach(async () => {
  spyOn(globalThis, 'fetch').mockImplementation(
    (async () => new Response(SVG)) as unknown as typeof fetch
  )
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root.render(<BaseEdit base={draft} />)
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

describe('BaseEdit', () => {
  test('shows the saved points and region names', async () => {
    expect(container.querySelector('h1')?.textContent).toBe(
      'Redagavimas: Lietuva'
    )
    expect(values('.point-list__item input')).toEqual(['A', 'B', 'C'])

    await click('2. Peržiūra')
    expect(values('.base-review__input')).toEqual(['Nida', 'Juodkrantė'])
  })

  test('offers no way to change the svg, the regex or region codes', async () => {
    const fields = () =>
      Array.from(container.querySelectorAll('input'), (input) =>
        input.getAttribute('aria-label')
      )

    expect(fields()).toEqual([1, 2, 3].map((n) => `${n} taško aprašymas`))
    await click('2. Peržiūra')

    expect(fields()).toEqual([1, 2].map((n) => `Regiono ${n} pavadinimas`))
    expect(
      Array.from(
        container.querySelectorAll('.base-review__code'),
        (cell) => cell.textContent
      )
    ).toEqual(['1', '2'])
  })

  test('lists the regions even when the svg cannot be loaded', async () => {
    spyOn(globalThis, 'fetch').mockImplementation(
      (async () => new Response('', {status: 404})) as unknown as typeof fetch
    )
    await act(async () => root.unmount())
    root = createRoot(container)
    await act(async () => {
      root.render(<BaseEdit base={draft} />)
    })
    await click('2. Peržiūra')

    expect(values('.base-review__input')).toEqual(['Nida', 'Juodkrantė'])
    expect(container.querySelector('.base-review__map')).toBeNull()
    expect(container.textContent).not.toContain('šabloną')
  })

  test('does not warn about leaving while nothing can be saved', () => {
    const event = new Event('beforeunload', {cancelable: true})
    window.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
  })
})
