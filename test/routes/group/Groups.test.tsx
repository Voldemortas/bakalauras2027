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
    '/group/map00002/all/data.json',
    '/group/map00002,map00001/all/data.json',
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

test('reports a group which cannot be loaded', async () => {
  spyOn(globalThis, 'fetch').mockImplementation(
    (async () => new Response('', {status: 404})) as unknown as typeof fetch
  )

  await click(0)

  expect(container.querySelector('[role="alert"]')?.textContent).toBe(
    'Nepavyko įkelti persidengimo. Pabandyk pasirinkti mažiau žemėlapių.'
  )
})
