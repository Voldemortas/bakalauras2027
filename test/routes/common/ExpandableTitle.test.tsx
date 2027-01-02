import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {ExpandableTitle} from 'src/routes/common/ExpandableTitle.tsx'

let container: HTMLDivElement
let root: Root
let textWidth: number

const widths = {scrollWidth: () => textWidth, clientWidth: () => 500}
const originals = Object.keys(widths).map(
  (key) =>
    [key, Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)] as const
)

beforeEach(() => {
  textWidth = 100
  for (const [key, get] of Object.entries(widths)) {
    Object.defineProperty(HTMLElement.prototype, key, {configurable: true, get})
  }
  container = document.createElement('div')
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  mock.restore()
  for (const [key, original] of originals) {
    if (original) Object.defineProperty(HTMLElement.prototype, key, original)
    else
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key]
  }
})

const render = () =>
  act(async () => root.render(<ExpandableTitle>Pavadinimas</ExpandableTitle>))
const heading = () => container.querySelector('h1')!
const shown = () => container.querySelector('.viewer-header__name-text')!
const spoken = () => container.querySelector('.viewer-header__name-spoken')!
const isExpanded = () =>
  heading().classList.contains('viewer-header__name--expanded')
const click = () => act(async () => heading().click())
const press = (key: string) =>
  act(async () => {
    heading().dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true}))
  })

test('shows one span and reads out the other', async () => {
  await render()

  expect(heading().children).toHaveLength(2)
  expect(shown().textContent).toBe('Pavadinimas')
  expect(shown().getAttribute('aria-hidden')).toBe('true')
  expect(spoken().textContent).toBe('Pavadinimas')
  expect(spoken().hasAttribute('aria-hidden')).toBe(false)
  expect(container.querySelector('button')).toBeNull()
})

test('does nothing when the title fits', async () => {
  await render()

  await click()
  await press('Enter')

  expect(isExpanded()).toBe(false)
  expect(heading().hasAttribute('tabindex')).toBe(false)
})

test('expands and collapses a title which does not fit', async () => {
  textWidth = 900
  await render()
  expect(heading().tabIndex).toBe(0)

  await click()
  expect(isExpanded()).toBe(true)

  textWidth = 500
  await click()
  expect(isExpanded()).toBe(false)

  textWidth = 900
  await render()
  await press('a')
  expect(isExpanded()).toBe(false)
  await press('Enter')
  expect(isExpanded()).toBe(true)
})

test('stays as it is while its text is being selected', async () => {
  textWidth = 900
  await render()
  spyOn(window, 'getSelection').mockReturnValue({
    toString: () => 'Pavad',
  } as Selection)

  await click()

  expect(isExpanded()).toBe(false)
})
