import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import getCividisValue from 'src/routes/group/cividis.ts'
import RegionEmbedded from 'src/routes/group/RegionEmbedded.tsx'
import {MAX_SCORE} from 'src/routes/group/regionScores.ts'
import {RegionViewer} from 'src/routes/group/RegionViewer.tsx'
import {record, SVG, withPhotos} from './record.ts'
import {openDirectLink} from 'test/openDirectLink.ts'
import {slideTo} from 'test/slideTo.ts'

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

const render = async (element = <RegionViewer base={base} maps={maps} />) => {
  await act(async () => root.render(element))
  await act(async () => Bun.sleep(5))
}
const text = (selector: string) =>
  Array.from(container.querySelectorAll(selector), (node) => node.textContent)
const regions = () =>
  Array.from(container.querySelectorAll('.map-paint__region'))
const fills = () => regions().map((node) => node.getAttribute('fill'))
const click = async (index: number) => {
  await act(async () => {
    regions()[index]!.dispatchEvent(new MouseEvent('click', {bubbles: true}))
  })
}

test('paints nothing until a region is picked', async () => {
  await render()

  expect(fills()).toEqual(['transparent', 'transparent', 'transparent'])
  expect(container.textContent).toContain('Spustelk punktą, su kuriuo lyginti.')
})

test('paints every region by its similarity to the picked one', async () => {
  await render()

  await click(1)

  expect(fills()).toEqual([
    getCividisValue(0.5)!,
    getCividisValue(1)!,
    getCividisValue(0.5)!,
  ])
  expect(text('.map-viewer__legend')).toEqual(['2 / 21', '1 / 22'])
  expect(text('.map-paint__region title')).toEqual([
    'Nida: 1 / 2',
    'Juodkrantė: 2 / 2',
    'Preila: 1 / 2',
  ])
  expect(text('.map-viewer__value')).toEqual(['Vienas', 'Du'])

  await click(0)
  expect(fills()).toEqual([
    getCividisValue(1)!,
    getCividisValue(1)!,
    getCividisValue(0)!,
  ])
  expect(text('.map-viewer__legend')).toEqual(['1 / 12', '0 / 11'])

  await click(0)
  expect(fills()).toEqual(['transparent', 'transparent', 'transparent'])
})

test('starts an embedded view at the region of its address', async () => {
  await render(
    <RegionEmbedded base={base} maps={maps} region="reg00002" scores={{}} />
  )

  expect(fills()).toEqual([
    getCividisValue(0.5)!,
    getCividisValue(1)!,
    getCividisValue(0.5)!,
  ])
  expect(container.querySelector('.map-viewer__title')).toBeNull()
  expect(container.querySelector('.map-sources')).toBeNull()
})

test('does not compare with a point whose sum is above the maximum', async () => {
  const many = Array.from({length: MAX_SCORE + 1}, (_, index) => ({
    ...maps[0]!,
    id: `many${index}`,
  }))
  await render(<RegionViewer base={base} maps={many} />)

  await click(0)

  expect(fills()).toEqual(['transparent', 'transparent', 'transparent'])
  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    'Šio punkto suma didesnė nei 255.'
  )
})

const shared = () =>
  Array.from(container.querySelectorAll('.share-buttons a'), (link) =>
    link.getAttribute('href')
  )

test('shares the picked point, or only the data without one', async () => {
  await render()
  expect(shared()).toEqual(['/similarity/map00001,map00002/json'])

  await click(1)

  expect(await openDirectLink(container)).toBe(
    '/similarity/map00001,map00002/reg00002'
  )
  expect(shared()).toEqual([
    '/similarity/map00001,map00002/reg00002/svg',
    '/similarity/map00001,map00002/reg00002/json',
  ])
})

test('shares only the data of a point whose sum is above the maximum', async () => {
  const many = Array.from({length: MAX_SCORE + 1}, (_, index) => ({
    ...maps[0]!,
    id: `many${index}`,
  }))
  await render(<RegionViewer base={base} maps={many} />)

  await click(0)

  expect(shared()).toHaveLength(1)
})

const PHOTO = 'https://example.com/p.png'
const slider = () =>
  container.querySelector<HTMLInputElement>('input[type="range"]')
const photo = () => container.querySelector(`image[href="${PHOTO}"]`)

test('fades into the photo shared by all the maps, aligned as the first', async () => {
  await render(<RegionViewer base={base} maps={withPhotos(PHOTO, PHOTO)} />)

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
  await render(<RegionViewer base={base} maps={withPhotos(...urls)} />)

  expect(slider()).toBeNull()
  expect(container.querySelector('.map-canvas__generated')).toBeNull()
})
