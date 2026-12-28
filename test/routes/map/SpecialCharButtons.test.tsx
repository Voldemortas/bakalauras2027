import {afterEach, beforeEach, expect, test} from 'bun:test'
import {act, createRef} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {SpecialCharButtons} from 'src/routes/map/SpecialCharButtons.tsx'

let container: HTMLDivElement
let root: Root
const fallbackRef = createRef<HTMLInputElement>()

beforeEach(async () => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () =>
    root.render(
      <>
        <input ref={fallbackRef} defaultValue="ab" />
        <SpecialCharButtons
          chars={'· ◌\u0301 ^^ss^^'}
          fallbackRef={fallbackRef}
        />
      </>
    )
  )
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

const press = (label: string) =>
  act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent === label)!
      .click()
  )

test('inserts at the cursor of the focused input', async () => {
  const input = fallbackRef.current!
  input.focus()
  input.setSelectionRange(1, 1)

  await press('·')

  expect(input.value).toBe('a·b')
})

test('falls back to the given input and drops the placeholder circle', async () => {
  const input = fallbackRef.current!
  input.blur()
  input.setSelectionRange(2, 2)

  await press('◌\u0301')

  expect(input.value).toBe('ab\u0301')
})

const format = (name: string) =>
  act(async () =>
    container
      .querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!
      .click()
  )

test.each([
  ['Pusjuodis', '**'],
  ['Kursyvas', '//'],
  ['Pabrauktas', '__'],
  ['Viršutinis indeksas', '^^'],
  ['Apatinis indeksas', ',,'],
])('%s wraps the selection', async (name, marker) => {
  const input = fallbackRef.current!
  input.focus()
  input.setSelectionRange(1, 2)

  await format(name)

  expect(input.value).toBe(`a${marker}b${marker}`)
  expect(input.selectionStart).toBe(6)
})

test('leaves the cursor between the markers without a selection', async () => {
  const input = fallbackRef.current!
  input.focus()
  input.setSelectionRange(1, 1)

  await format('Apatinis indeksas')

  expect(input.value).toBe('a,,,,b')
  expect([input.selectionStart, input.selectionEnd]).toEqual([3, 3])
})

test('shows a formatted character entry and inserts its markup', async () => {
  const button = Array.from(container.querySelectorAll('button')).find(
    (b) => b.innerHTML === '<sup>ss</sup>'
  )!
  const input = fallbackRef.current!
  input.setSelectionRange(2, 2)

  await act(async () => button.click())

  expect(input.value).toBe('ab^^ss^^')
})
