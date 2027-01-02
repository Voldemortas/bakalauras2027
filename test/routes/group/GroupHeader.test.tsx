import {afterEach, beforeEach, expect, mock, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {GroupHeader, type GroupControls} from 'src/routes/group/GroupHeader.tsx'
import {record} from './record.ts'

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

const mapsOf = (count: number) =>
  Array.from({length: count}, (_, index) => ({
    ...record.maps[0]!,
    id: `map${index}`,
    name: `Nr${index}`,
    mapCode: `K-${index}`,
  }))
const render = (count: number, controls: GroupControls = {}, path?: string) =>
  act(async () =>
    root.render(
      <GroupHeader maps={mapsOf(count)} path={path} {...controls}>
        <p className="modes">Rodiniai</p>
      </GroupHeader>
    )
  )
const labels = () =>
  Array.from(
    container.querySelectorAll('.viewer-header__label'),
    (node) => node.textContent
  )
const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (node) =>
      node.textContent === label || node.getAttribute('aria-label') === label
  )
const click = (label: string) => act(async () => button(label)!.click())

test('shows the code of every map, with its name on hover', async () => {
  await render(8)

  expect(labels()).toHaveLength(8)
  expect(
    container.querySelector('.viewer-header__map')?.getAttribute('title')
  ).toBe('Nr0')
  expect(container.querySelector('.modes')).not.toBeNull()
})

test('removes one map or all of them', async () => {
  const onRemove = mock((_id: string) => {})
  const onClear = mock(() => {})
  await render(3, {onRemove, onClear})

  await click('Pašalinti K-1')
  await click('Išvalyti visus')

  expect(onRemove.mock.calls).toEqual([['map1']])
  expect(onClear).toHaveBeenCalledTimes(1)
})

test('offers nothing to remove when it cannot', async () => {
  await render(2)

  expect(container.querySelector('.viewer-header__remove')).toBeNull()
  expect(button('Išvalyti visus')).toBeUndefined()
})

test('has nothing to clear without maps', async () => {
  await render(0, {onClear: () => {}})

  expect(button('Išvalyti visus')).toBeUndefined()
})

test('shares only when there is something to share', async () => {
  await render(2)
  expect(container.querySelector('a')).toBeNull()

  await render(2, {}, '/overlay/a,b')
  expect(button('Dalintis')).toBeDefined()
  expect(container.querySelector('a[href="/overlay/a,b/json"]')).not.toBeNull()
})

test.each([
  [1, 'Nr0'],
  [8, '8 žemėlapių kombinacija'],
  [21, '21 žemėlapio kombinacija'],
])('titles the embedded view of %i maps', async (count, title) => {
  await act(async () =>
    root.render(
      <GroupHeader
        maps={mapsOf(count)}
        path="/overlay/a"
        linkPath="/overlay/a"
      />
    )
  )
  await click('Dalintis')

  expect(
    container.querySelector<HTMLInputElement>(
      'input[aria-label="Įterpti (iframe)"]'
    )!.value
  ).toContain(`title="${title}"`)
})

test('keeps clearing beside the maps, above the view switch and sharing', async () => {
  await render(2, {onClear: () => {}}, '/overlay/a,b')

  expect(
    container.querySelector('.viewer-header__lead .viewer-header__clear')
  ).not.toBeNull()
  expect(
    Array.from(
      container.querySelector('.viewer-header__bar')!.children,
      (node) => node.classList[0]
    )
  ).toEqual(['viewer-header__lead', 'modes', 'share-buttons'])
  expect(container.querySelector('.viewer-header--stacked')).not.toBeNull()
})
