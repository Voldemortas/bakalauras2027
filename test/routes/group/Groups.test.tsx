import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {MAX_GROUP_MAPS} from 'src/routes/group/groupCombos.ts'
import Groups from 'src/routes/group/Groups.tsx'
import type {BrowsedMap} from 'src/routes/landing/getLandingParams.ts'
import {record, SVG} from './record.ts'

const browsed = (map: Partial<BrowsedMap>): BrowsedMap => ({
  id: 'map00001',
  name: 'Balsiai',
  mapCode: '',
  tags: [],
  legends: ['Vienas'],
  baseId: 'base0001',
  baseName: 'Lietuva',
  regionCount: 3,
  paintedCount: 2,
  author: null,
  editedAt: 0,
  isPublished: true,
  ...map,
})

const maps = [
  browsed({}),
  browsed({id: 'map00002', name: 'Priebalsiai'}),
  browsed({
    id: 'map00003',
    name: 'Latviai',
    baseId: 'base0002',
    baseName: 'Latvija',
  }),
]

let container: HTMLDivElement
let root: Root
let requested: string[]

beforeEach(async () => {
  requested = []
  spyOn(globalThis, 'fetch').mockImplementation((async (url: string) => {
    if (url.endsWith('.svg')) return new Response(SVG)
    requested.push(url)
    return Response.json(record)
  }) as unknown as typeof fetch)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => root.render(<Groups maps={maps} />))
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

const names = () =>
  Array.from(
    container.querySelectorAll('.map-browser__name'),
    (node) => node.textContent
  )
const click = async (index: number) => {
  const cards =
    container.querySelectorAll<HTMLButtonElement>('.map-browser__card')
  await act(async () => cards[index]!.click())
  await act(async () => Bun.sleep(5))
}
const baseSelect = () => container.querySelector('select')!

test('starts with nothing selected', () => {
  expect(names()).toEqual(['Balsiai', 'Priebalsiai', 'Latviai'])
  expect(container.textContent).toContain('Pasirink bent vieną žemėlapį.')
  expect(requested).toEqual([])
})

test('hides maps of other bases and loads the selected group', async () => {
  await click(1)

  expect(names()).toEqual(['Balsiai', 'Priebalsiai'])
  expect(baseSelect().value).toBe('base0001')
  expect(baseSelect().disabled).toBe(true)

  await click(0)

  expect(requested).toEqual([
    '/overlay/map00002/json',
    '/overlay/map00002,map00001/json',
  ])
  expect(container.querySelector('.map-viewer__card')).not.toBeNull()

  await click(0)
  await click(1)

  expect(names()).toEqual(['Balsiai', 'Priebalsiai', 'Latviai'])
  expect(baseSelect().disabled).toBe(false)
  expect(container.querySelector('.map-viewer__card')).toBeNull()
})

test('asks for fewer maps instead of loading too many', async () => {
  const many = Array.from({length: MAX_GROUP_MAPS + 1}, (_, index) =>
    browsed({id: `many${index}`})
  )
  await act(async () => root.render(<Groups maps={many} />))

  for (const index of many.keys()) await click(index)

  expect(requested).toHaveLength(MAX_GROUP_MAPS)
  expect(container.textContent).toContain(
    `Galima pasirinkti daugiausia ${MAX_GROUP_MAPS} žemėlapius.`
  )
  expect(container.querySelector('.map-viewer__card')).toBeNull()
})

const mode = async (label: string) => {
  const button = Array.from(
    container.querySelectorAll<HTMLButtonElement>('.map-viewer__mode')
  ).find((candidate) => candidate.textContent === label)!
  await act(async () => button.click())
  await act(async () => Bun.sleep(5))
}

test('switches to the region view, which takes any number of maps', async () => {
  const many = Array.from({length: MAX_GROUP_MAPS + 1}, (_, index) =>
    browsed({id: `many${index}`})
  )
  await act(async () => root.render(<Groups maps={many} />))
  for (const index of many.keys()) await click(index)

  await mode('Panašumas')

  expect(requested.at(-1)).toBe(
    `/similarity/${many.map(({id}) => id).join()}/json`
  )
  expect(container.textContent).toContain('Spustelk punktą, su kuriuo lyginti.')

  await mode('Deriniai')
  expect(container.querySelector('.map-viewer__card')).toBeNull()
})

test('reports a region view which cannot be loaded', async () => {
  spyOn(globalThis, 'fetch').mockImplementation(
    (async () => new Response('', {status: 404})) as unknown as typeof fetch
  )

  await mode('Panašumas')
  await click(0)

  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    'Nepavyko įkelti persidengimo.'
  )
})

test('reports a group which cannot be loaded', async () => {
  spyOn(globalThis, 'fetch').mockImplementation(
    (async () => new Response('', {status: 404})) as unknown as typeof fetch
  )

  await click(0)

  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    'Nepavyko įkelti persidengimo. Pabandyk pasirinkti mažiau žemėlapių.'
  )
})

const pickRegion = async (index: number) => {
  const region = container.querySelectorAll('.map-paint__region')[index]!
  await act(async () => {
    region.dispatchEvent(new MouseEvent('click', {bubbles: true}))
  })
}
const pointName = () =>
  container.querySelector('.map-viewer__point-name')?.textContent

test.each(['Deriniai', 'Panašumas'])(
  'keeps the point while maps change until none are left (%s)',
  async (view) => {
    await mode(view)
    await click(0)
    await pickRegion(1)

    await click(1)
    expect(pointName()).toBe('Juodkrantė')

    await click(0)
    expect(pointName()).toBe('Juodkrantė')

    await click(1)
    await click(0)
    expect(container.querySelector('.map-viewer__card')).not.toBeNull()
    expect(pointName()).toBeUndefined()
  }
)

test('keeps the point between views and while there are too many maps', async () => {
  const many = Array.from({length: MAX_GROUP_MAPS + 1}, (_, index) =>
    browsed({id: `many${index}`})
  )
  await act(async () => root.render(<Groups maps={many} />))
  await click(0)
  await pickRegion(1)

  await mode('Panašumas')
  expect(pointName()).toBe('Juodkrantė')

  for (const index of many.keys()) if (index) await click(index)
  await mode('Deriniai')
  await click(0)

  expect(pointName()).toBe('Juodkrantė')
})

test('writes the shown mode after the hash', async () => {
  expect(window.location.hash).toBe('#combos')

  await mode('Panašumas')

  expect(window.location.hash).toBe('#similarity')
})

test('opens the mode of the address', async () => {
  await act(async () => root.unmount())
  window.history.replaceState(null, '', '#similarity')
  root = createRoot(container)
  await act(async () => root.render(<Groups maps={maps} />))

  await click(0)

  expect(requested).toEqual(['/similarity/map00001/json'])
})
