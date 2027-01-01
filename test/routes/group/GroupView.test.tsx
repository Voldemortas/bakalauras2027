import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import GroupView from 'src/routes/group/GroupView.tsx'
import RegionView from 'src/routes/group/RegionView.tsx'
import {record, SVG} from './record.ts'

const {base, maps} = record
let container: HTMLDivElement
let root: Root

beforeEach(() => {
  spyOn(globalThis, 'fetch').mockImplementation(
    (async () => new Response(SVG)) as unknown as typeof fetch
  )
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

const render = async (element: React.ReactElement) => {
  await act(async () => root.render(element))
  await act(async () => Bun.sleep(5))
}

test('shows the combos with the heading and the sources', async () => {
  await render(<GroupView {...record} />)

  expect(container.querySelector('.map-viewer__title')).not.toBeNull()
  expect(container.querySelector('.map-sources')).not.toBeNull()
  expect(container.querySelectorAll('.map-viewer__filter')).toHaveLength(3)
})

test('starts the similarity view at the region of its address', async () => {
  await render(
    <RegionView base={base} maps={maps} region="reg00002" scores={{}} />
  )

  expect(container.querySelector('.map-viewer__point-code')).not.toBeNull()
  expect(container.querySelector('.map-viewer__title')).not.toBeNull()
  expect(
    container.querySelector('.share-buttons a')?.getAttribute('href')
  ).toBe('/similarity/map00001,map00002/reg00002')
})
