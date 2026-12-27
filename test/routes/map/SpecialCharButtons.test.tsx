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
        <SpecialCharButtons fallbackRef={fallbackRef} />
      </>
    )
  )
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

const press = (title: string) =>
  act(async () =>
    container.querySelector<HTMLButtonElement>(`[title="${title}"]`)!.click()
  )

test('inserts at the cursor of the focused input', async () => {
  const input = fallbackRef.current!
  input.focus()
  input.setSelectionRange(1, 1)

  await press('long')

  expect(input.value).toBe('a\u0387b')
})

test('falls back to the given input and drops the placeholder circle', async () => {
  const input = fallbackRef.current!
  input.blur()
  input.setSelectionRange(2, 2)

  await press('acute')

  expect(input.value).toBe('ab\u0301')
})
