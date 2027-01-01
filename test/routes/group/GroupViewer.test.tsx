import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import GroupEmbedded from 'src/routes/group/GroupEmbedded.tsx'
import {GroupViewer} from 'src/routes/group/GroupViewer.tsx'
import {record, SVG, withPhotos} from './record.ts'
import {openDirectLink} from 'test/openDirectLink.ts'
import {slideTo} from 'test/slideTo.ts'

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

const render = async (element = <GroupViewer {...record} />) => {
  await act(async () => root.render(element))
  await act(async () => Bun.sleep(5))
}
const text = (selector: string) =>
  Array.from(container.querySelectorAll(selector), (node) => node.textContent)
const regions = () =>
  Array.from(container.querySelectorAll('.map-paint__region'))
const fills = () => regions().map((node) => node.getAttribute('fill'))
const filter = async (index: number) => {
  const buttons = container.querySelectorAll<HTMLButtonElement>(
    '.map-viewer__filter'
  )
  await act(async () => buttons[index]!.click())
}
const click = async (index: number) => {
  await act(async () => {
    regions()[index]!.dispatchEvent(new MouseEvent('click', {bubbles: true}))
  })
}

test('colors the regions by their combo and lists the combos', async () => {
  await render()

  expect(fills()).toEqual(['#111111', '#222222', '#333333'])
  expect(text('.map-viewer__filter')).toEqual([
    'Vienas (A-1) + ∅ (Priebalsiai)1',
    'Vienas (A-1) + Du (Priebalsiai)1',
    '∅ (A-1) + Du (Priebalsiai)1',
  ])
})

test('lists only the combos, under the values heading', async () => {
  await render()

  expect(text('.map-viewer__side .subheading')).toEqual(['Reikšmės'])
  expect(text('.map-viewer__count')).toEqual(['1', '1', '1'])
})

test('shows the regions having any of the picked colors', async () => {
  await render()

  await filter(0)
  expect(fills()).toEqual(['#111111'])

  await filter(2)
  expect(fills()).toEqual(['#111111', '#333333'])

  await filter(0)
  expect(fills()).toEqual(['#333333'])

  await filter(2)
  expect(fills()).toEqual(['#111111', '#222222', '#333333'])
})

test('stripes a region of several combos and shows all its colors', async () => {
  const combos = [
    record.combos[0]!,
    {...record.combos[1]!, regions: ['reg00002', 'reg00001']},
  ]
  await render(<GroupViewer {...record} combos={combos} />)

  expect(fills()[0]).toStartWith('url(#')

  await filter(1)
  expect(fills()).toHaveLength(2)

  await click(0)
  expect(
    Array.from(
      container.querySelectorAll<HTMLElement>('.group-viewer__point-color'),
      (swatch) => swatch.style.background
    )
  ).toEqual(['#111111', '#222222'])
})

test('paints a single picked combo solid and stripes two', async () => {
  const combos = [
    {...record.combos[0]!, regions: ['reg00001', 'reg00002']},
    record.combos[1]!,
    {...record.combos[2]!, regions: ['reg00002']},
  ]
  await render(<GroupViewer {...record} combos={combos} />)

  await filter(1)
  expect(fills()).toEqual(['#222222'])

  await filter(0)
  expect(fills()).toEqual(['#111111', 'url(#stripe-combo-0-combo-1)'])
  expect(container.querySelectorAll('pattern')).toHaveLength(1)
})

test('shows the values of all maps for a clicked region', async () => {
  await render()

  await click(1)

  expect(text('.map-viewer__point-name')).toEqual(['Juodkrantė'])
  expect(text('.map-viewer__value')).toEqual(['Vienas', 'Du'])
  expect(text('.group-viewer__point-map')).toEqual(['Balsiai', 'Priebalsiai'])

  await click(1)
  expect(text('.map-viewer__point-name')).toEqual([])
})

test('shows the empty set for a map without a value at the point', async () => {
  await render()

  await click(0)

  expect(text('.group-viewer__point-map')).toEqual(['Balsiai', 'Priebalsiai'])
  expect(text('.map-viewer__value')).toEqual(['Vienas', '∅'])
})

const withEmptyRegion = {
  ...record,
  maps: [
    record.maps[0]!,
    {
      ...record.maps[1]!,
      legends: [{id: 'b', label: 'Du', regions: ['reg00002']}],
    },
  ],
  combos: record.combos.slice(0, 2),
}

test('stripes and lists the regions empty in all maps', async () => {
  await render(<GroupViewer {...withEmptyRegion} />)

  expect(fills()).toEqual(['#111111', '#222222', 'url(#stripe-no-data)'])
  expect(text('.map-viewer__filter').at(-1)).toBe('Nėra duomenų1')

  await click(2)
  expect(text('.map-viewer__value')).toEqual(['∅', '∅'])

  await filter(2)
  expect(fills()).toEqual(['url(#stripe-no-data)'])
  await filter(0)
  expect(fills()).toEqual(['#111111', 'url(#stripe-no-data)'])
})

test('leaves the empty regions blank when a map does not show no data', async () => {
  const [first, second] = withEmptyRegion.maps
  const maps = [first!, {...second!, showNoData: false}]
  await render(<GroupViewer {...withEmptyRegion} maps={maps} />)

  expect(fills()).toEqual(['#111111', '#222222', 'transparent'])
  expect(text('.map-viewer__filter')).toHaveLength(2)
})

test('deselects a region which gets filtered out', async () => {
  await render()
  await click(0)

  await filter(2)

  expect(text('.map-viewer__point-name')).toEqual([])
})

test('shows the sources', async () => {
  await render()

  expect(container.textContent).toContain('Atlasas')
})

test('heads the group with the map codes and names', async () => {
  const [first, second] = record.maps
  const maps = [
    {...first!, name: '//Balsiai//'},
    {...second!, mapCode: 'B-2'},
  ]
  await render(<GroupViewer {...record} maps={maps} />)

  expect(text('.map-viewer__code')).toEqual(['A-1', 'B-2'])
  expect(text('.map-viewer__title')).toEqual(['Balsiai + Priebalsiai'])
  expect(container.querySelector('.map-viewer__title em')).not.toBeNull()
})

test('shows each code once and no empty code line', async () => {
  const same = record.maps.map((map) => ({...map, mapCode: 'A-1'}))
  await render(<GroupViewer {...record} maps={same} />)
  expect(text('.map-viewer__code')).toEqual(['A-1'])

  const none = record.maps.map((map) => ({...map, mapCode: ''}))
  await render(<GroupViewer {...record} maps={none} />)
  expect(container.querySelector('.map-viewer__breadcrumb')).toBeNull()
})

test('embeds only the map card', async () => {
  await render(<GroupEmbedded {...record} />)

  expect(container.querySelector('.map-viewer__card')).not.toBeNull()
  expect(container.querySelector('.map-sources')).toBeNull()
  expect(container.querySelector('.map-viewer__title')).toBeNull()
})

test('reports a base svg which cannot be loaded', async () => {
  spyOn(globalThis, 'fetch').mockImplementation(
    (async () => new Response('', {status: 404})) as unknown as typeof fetch
  )

  await render()

  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    'Nepavyko įkelti SVG.'
  )
})

const shared = () =>
  Array.from(container.querySelectorAll('.share-buttons a'), (link) =>
    link.getAttribute('href')
  )

test('shares the combined maps', async () => {
  await render()

  expect(await openDirectLink(container)).toBe('/overlay/map00001,map00002')
  expect(shared()).toEqual([
    '/overlay/map00001,map00002/svg',
    '/overlay/map00001,map00002/json',
  ])
})

test('has no share buttons when embedded', async () => {
  await render(<GroupEmbedded {...record} />)

  expect(container.querySelector('.share-buttons')).toBeNull()
})

const PHOTO = 'https://example.com/p.png'
const slider = () =>
  container.querySelector<HTMLInputElement>('input[type="range"]')
const photo = () => container.querySelector(`image[href="${PHOTO}"]`)

test('fades into the photo shared by all the maps, aligned as the first', async () => {
  await render(<GroupViewer {...record} maps={withPhotos(PHOTO, PHOTO)} />)

  expect(slider()!.value).toBe('0')
  expect(photo()).toBeNull()

  await slideTo(slider()!, 100)

  expect(photo()?.getAttribute('opacity')).toBe('1')
  const generated = container.querySelector('.map-canvas__generated')!
  expect(generated.getAttribute('opacity')).toBe('0.1')
  expect(generated.querySelector('g')?.getAttribute('transform')).toContain(
    'translate(5 0)'
  )
})

test.each([
  ['different photos', [PHOTO, 'https://example.com/q.png']],
  ['a map without a photo', [PHOTO, '']],
])('has no photo slider for %s', async (_, urls) => {
  await render(<GroupViewer {...record} maps={withPhotos(...urls)} />)

  expect(slider()).toBeNull()
  expect(container.querySelector('.map-canvas__generated')).toBeNull()
})
