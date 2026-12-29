import {afterEach, beforeEach, expect, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {GroupHeader} from 'src/routes/group/GroupHeader.tsx'
import {record} from './record.ts'

let container: HTMLDivElement
let root: Root
let namesWidth: number

const widths = {offsetWidth: () => namesWidth, clientWidth: () => 500}
const originals = Object.keys(widths).map(
  (key) =>
    [key, Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)] as const
)

beforeEach(() => {
  namesWidth = 100
  for (const [key, get] of Object.entries(widths)) {
    Object.defineProperty(HTMLElement.prototype, key, {configurable: true, get})
  }
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  for (const [key, original] of originals) {
    if (original) Object.defineProperty(HTMLElement.prototype, key, original)
    else
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key]
  }
})

const mapsOf = (count: number) =>
  Array.from({length: count}, (_, index) => ({
    ...record.maps[0]!,
    id: `map${index}`,
    name: `Nr${index}`,
    mapCode: `K-${index}`,
  }))
const render = (count: number) =>
  act(async () =>
    root.render(<GroupHeader maps={mapsOf(count)} path="/group/a/all" />)
  )
const codes = () =>
  Array.from(
    container.querySelectorAll('.map-viewer__code'),
    (node) => node.textContent
  )
const title = () => container.querySelector('.map-viewer__title')!.textContent
const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (node) => node.textContent === label
  )
const click = (label: string) => act(async () => button(label)!.click())

test('shows names which fit without a count or a toggle', async () => {
  await render(2)

  expect(title()).toBe('Nr0 + Nr1')
  expect(button('Rodyti visus 2 pavadinimus')).toBeUndefined()
})

test('counts the maps and offers all names when they do not fit', async () => {
  namesWidth = 900
  await render(8)

  expect(title()).toStartWith('8 žemėlapių kombinacija: Nr0 + Nr1')
  expect(codes()).toEqual(['K-0', 'K-1', 'K-2', 'K-3', 'K-4'])

  await click('Rodyti visus 8 pavadinimus')
  expect(codes()).toHaveLength(8)
  expect(
    container.querySelector('.viewer-header__name--expanded')
  ).not.toBeNull()

  await click('Rodyti mažiau')
  expect(codes()).toHaveLength(5)
  expect(container.querySelector('.viewer-header__name--expanded')).toBeNull()
})

test('opens all codes and names from the codes too', async () => {
  namesWidth = 900
  await render(12)

  await click('+7 daugiau')

  expect(codes()).toHaveLength(12)
  expect(button('Rodyti mažiau')).toBeDefined()
})

test('collapses long codes even when the names fit', async () => {
  await render(6)

  await click('+1 daugiau')
  expect(codes()).toHaveLength(6)

  await click('mažiau')
  expect(codes()).toHaveLength(5)
})

test('agrees the words with the number of maps', async () => {
  namesWidth = 900
  await render(21)

  expect(title()).toStartWith('21 žemėlapio kombinacija: ')
  expect(button('Rodyti visus 21 pavadinimą')).toBeDefined()
})

test('does not call a single map a combination', async () => {
  namesWidth = 900
  await render(1)

  expect(title()).toBe('Nr0')
  expect(button('Rodyti visą pavadinimą')).toBeDefined()

  await click('Rodyti visą pavadinimą')
  expect(button('Rodyti mažiau')).toBeDefined()
})
