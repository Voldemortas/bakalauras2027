import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import Landing from 'src/routes/landing/Landing.tsx'
import type {BrowsedMap} from 'src/routes/landing/getLandingParams.ts'

const browsed = (map: Partial<BrowsedMap>): BrowsedMap => ({
  id: 'map00001',
  name: '**Dvibalsiai**',
  mapCode: 'LKA-I-014',
  tags: ['Fonetika'],
  legends: ['Vienas', 'Du'],
  baseId: 'base0001',
  baseName: 'Lietuva',
  regionCount: 714,
  paintedCount: 482,
  ...map,
})

const maps = [
  browsed({}),
  browsed({
    id: 'map00002',
    name: 'Priebalsiai',
    mapCode: '',
    tags: [],
    legends: ['Kietas'],
    baseId: 'base0002',
    baseName: 'Aukštaitija',
    regionCount: 1,
    paintedCount: 1,
  }),
]

let container: HTMLDivElement
let root: Root
let requested: string[]
let respond: (url: string) => Response

const record = (name: string, id = 'map00001') => ({
  id,
  map: {
    name,
    mapCode: '',
    tags: [],
    photoUrl: '',
    transform: {xOffset: 0, yOffset: 0, scaleX: 1, scaleY: 1, rotation: 0},
    legends: [],
  },
  base: {svgUrl: 'https://example.com/a.svg', regions: []},
})

const render = async (listed = maps) => {
  await act(async () => root.render(<Landing maps={listed} />))
  await act(async () => Bun.sleep(5))
}
const text = (selector: string) =>
  Array.from(container.querySelectorAll(selector), (node) => node.textContent)
const cards = () =>
  Array.from(
    container.querySelectorAll<HTMLButtonElement>('.map-browser__card')
  )
const title = () => container.querySelector('.map-viewer__title')?.textContent

const change = async (selector: string, value: string) => {
  const field = container.querySelector<HTMLInputElement>(selector)!
  const prototype = Object.getPrototypeOf(field)
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(field, value)
    field.dispatchEvent(new Event('input', {bubbles: true}))
    field.dispatchEvent(new Event('change', {bubbles: true}))
  })
}
const search = (query: string) => change('input[type="search"]', query)

beforeEach(() => {
  requested = []
  respond = (url) =>
    Response.json(
      url.includes('map00002') ? record('Antras', 'map00002') : record('Pirmas')
    )
  spyOn(globalThis, 'fetch').mockImplementation((async (url: string) => {
    if (url.endsWith('.svg')) return new Response('<svg/>')
    requested.push(url)
    return respond(url)
  }) as unknown as typeof fetch)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

describe('Landing', () => {
  test('lists the maps with their code, name and counts', async () => {
    await render()

    expect(text('.map-browser__code')).toEqual(['LKA-I-014'])
    expect(text('.map-browser__name')).toEqual(['Dvibalsiai', 'Priebalsiai'])
    expect(text('.map-browser__meta')).toEqual([
      '482 / 714 kalbinių punktų · 2 legendos kategorijos',
      '1 / 1 kalbinis punktas · 1 legendos kategorija',
    ])
    expect(text('.map-browser__total')).toEqual(['2'])
    expect(text('.map-browser__shown')).toEqual([
      'Rodoma 2 iš 2 suskaitmenintų žemėlapių',
    ])
  })

  test('shows the tags after the code, also without one', async () => {
    await render([
      browsed({tags: ['Fonetika', 'Dvibalsiai']}),
      browsed({id: 'map00002', mapCode: '', tags: ['Morfologija']}),
      browsed({id: 'map00003', mapCode: '', tags: []}),
    ])

    expect(text('.map-browser__breadcrumb')).toEqual([
      'LKA-I-014Fonetika · Dvibalsiai',
      'Morfologija',
    ])
    expect(text('.map-browser__tags')).toEqual([
      'Fonetika · Dvibalsiai',
      'Morfologija',
    ])
  })

  test('shows the first map and then the chosen one', async () => {
    await render()

    expect(requested).toEqual(['/map/map00001/data.json'])
    expect(title()).toBe('Pirmas')
    expect(cards()[0]!.getAttribute('aria-current')).toBe('true')

    await act(async () => cards()[1]!.click())
    await act(async () => Bun.sleep(5))

    expect(title()).toBe('Antras')
    expect(
      container.querySelector('.share-buttons a')?.getAttribute('href')
    ).toBe('/map/map00002')
    expect(cards()[1]!.getAttribute('aria-current')).toBe('true')
    expect(container.querySelector('.map-viewer__facts')).toBeNull()
    expect(container.querySelector('.map-viewer__actions')).toBeNull()
    expect(cards()[0]!.hasAttribute('aria-current')).toBe(false)
  })

  test('filters the list by the query, keeping the shown map', async () => {
    await render()

    await search('kietas')

    expect(text('.map-browser__name')).toEqual(['Priebalsiai'])
    expect(text('.map-browser__shown')).toEqual([
      'Rodoma 1 iš 2 suskaitmenintų žemėlapių',
    ])
    expect(title()).toBe('Pirmas')

    await search('nėra tokio')

    expect(cards()).toHaveLength(0)
    expect(container.textContent).toContain('Nieko nerasta.')
  })

  test('filters the list by base', async () => {
    await render()

    expect(text('option')).toEqual(['Visi pagrindai', 'Aukštaitija', 'Lietuva'])

    await change('select', 'base0002')

    expect(text('.map-browser__name')).toEqual(['Priebalsiai'])
  })

  test('reports a map which could not be loaded', async () => {
    respond = () => new Response('', {status: 404})

    await render()

    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Nepavyko įkelti žemėlapio.'
    )
  })

  test('reports a failed request', async () => {
    respond = () => {
      throw new Error('offline')
    }

    await render()

    expect(container.querySelector('[role="alert"]')).not.toBeNull()
  })

  test('loads a failed map again when its card is clicked', async () => {
    const working = respond
    respond = () => new Response('', {status: 500})
    await render()
    respond = working

    await act(async () => cards()[0]!.click())
    await act(async () => Bun.sleep(5))

    expect(title()).toBe('Pirmas')
    expect(container.textContent).not.toContain('Nepavyko įkelti žemėlapio.')

    await act(async () => cards()[0]!.click())

    expect(requested).toHaveLength(2)
  })

  test('says when there are no maps', async () => {
    await render([])

    expect(container.textContent).toContain('Žemėlapių dar nėra.')
    expect(requested).toEqual([])
  })
})
