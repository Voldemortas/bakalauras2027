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
import MapPreview from 'src/routes/map/MapPreview.tsx'
import type {MapPreviewRecord} from 'src/routes/map/getMapPreviewParams.ts'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path id="r_1" d="M0 0h10v10z"/><path id="r_2" d="M50 50h10v10z"/>
</svg>`
const SVG_URL = 'https://example.com/a.svg'
const PHOTO_URL = 'https://example.com/p.png'

const record: MapPreviewRecord = {
  id: 'map00001',
  editedAt: Date.UTC(2026, 4, 17, 12),
  author: 'Rasa Rasaitė, VU',
  canEdit: false,
  map: {
    name: 'Tarmės',
    baseId: 'base0001',
    source: '',
    photoUrl: PHOTO_URL,
    isPublished: true,
    transform: {xOffset: 1, yOffset: 2, scaleX: 1, scaleY: 1, rotation: 0},
    alignmentPoints: [],
    legendArea: null,
    legends: [
      {
        id: 'leg00001',
        label: '**Vienas**',
        color: '#ff0000',
        regions: ['reg00001', 'reg00002'],
      },
      {id: 'leg00002', label: 'Du', color: '#00ff00', regions: ['reg00002']},
      {id: 'leg00003', label: 'Trys', color: '#0000ff', regions: []},
    ],
  },
  base: {
    id: 'base0001',
    name: 'Lietuva',
    svgUrl: SVG_URL,
    points: [],
    regions: [
      {id: 'reg00001', code: '1', name: 'Nida'},
      {id: 'reg00002', code: '2', name: 'Juodkrantė'},
    ],
    legendArea: null,
    specialCharacters: '',
  },
}

let container: HTMLDivElement
let root: Root
let requests: {url: string; method?: string}[]
let loadSvg: () => Promise<Response>

const render = async (props: Partial<MapPreviewRecord> = {}) => {
  await act(async () => root.render(<MapPreview {...record} {...props} />))
  await act(async () => Bun.sleep(5))
}
const text = (selector: string) =>
  Array.from(container.querySelectorAll(selector), (node) => node.textContent)
const link = (label: string) =>
  Array.from(container.querySelectorAll('a'))
    .find((a) => a.textContent === label)
    ?.getAttribute('href')
const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (b) => b.textContent === label
  )
const click = (element: Element) =>
  act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true}))
  })
const images = () =>
  Array.from(container.querySelectorAll('image'), (image) =>
    image.getAttribute('href')
  )

beforeEach(() => {
  requests = []
  loadSvg = async () => new Response(SVG)
  spyOn(globalThis, 'fetch').mockImplementation((async (
    url: string,
    init?: RequestInit
  ) => {
    requests.push({url, method: init?.method})
    return init?.method ? new Response(null, {status: 204}) : loadSvg()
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

describe('MapPreview', () => {
  test('shows the name, base, edit date and author', async () => {
    await render()

    expect(text('h1')).toEqual(['Tarmės'])
    expect(text('.map-view__term')).toEqual([
      'Pagrindas',
      'Redaguota',
      'Autorius',
    ])
    expect(text('.map-view__value')).toEqual([
      'Lietuva',
      '2026-05-17',
      'Rasa Rasaitė, VU',
    ])
  })

  test('shows a dash without author info', async () => {
    for (const author of [null, '']) {
      await render({author})

      expect(text('.map-view__value').at(-1)).toBe('—')
    }
  })

  test('formats the name in the heading', async () => {
    await render({map: {...record.map, name: '**Tarmės** a^^2^^'}})

    const heading = container.querySelector('h1')!
    expect(heading.textContent).toBe('Tarmės a2')
    expect(heading.querySelector('strong')?.textContent).toBe('Tarmės')
    expect(heading.querySelector('sup')?.textContent).toBe('2')
  })

  test('has no editor actions or details for simple users', async () => {
    await render()

    expect(link('Redaguoti')).toBeUndefined()
    expect(link('Grįžti į sąrašą')).toBeUndefined()
    expect(button('Ištrinti')).toBeUndefined()
    expect(container.textContent).not.toContain('Paskelbtas')
  })

  test('shows editor actions and details to editors', async () => {
    await render({canEdit: true})

    expect(link('Redaguoti')).toBe('/map/map00001/edit')
    expect(link('Grįžti į sąrašą')).toBe('/map/list')
    expect(button('Ištrinti')).toBeDefined()
    expect(text('.map-view__value')).toEqual([
      'Lietuva',
      '2026-05-17',
      'Rasa Rasaitė, VU',
      'Taip',
    ])

    await render({
      canEdit: true,
      map: {...record.map, isPublished: false},
    })

    expect(text('.map-view__value').slice(2)).toEqual([
      'Rasa Rasaitė, VU',
      'Ne',
    ])
  })

  test('returns to the list after deleting the map', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(true)
    const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
    await render({canEdit: true})

    await click(button('Ištrinti')!)

    expect(confirm.mock.calls[0]![0]).toContain('„Tarmės“')
    expect(requests.at(-1)).toEqual({url: '/map/map00001', method: 'DELETE'})
    expect(assign).toHaveBeenCalledWith('/map/list')
  })

  test('draws the painted regions with the legend', async () => {
    await render()

    const svg = container.querySelector('.map-canvas__svg')!
    expect(svg.getAttribute('viewBox')).toBe('0 0 100 100')
    expect(images()).toEqual([PHOTO_URL, SVG_URL])
    expect(
      Array.from(svg.querySelectorAll('g > path'), (path) => [
        path.querySelector('title')?.textContent,
        path.getAttribute('fill'),
      ])
    ).toEqual([
      ['Nida', '#ff0000'],
      ['Juodkrantė', 'url(#stripe-leg00001-leg00002)'],
    ])
    expect(svg.querySelector('pattern')).not.toBeNull()
    expect(text('foreignObject li')).toEqual(['Vienas', 'Du', 'Trys'])
  })

  test('places the legend in the area of the base, not of the picture', async () => {
    await render({
      map: {
        ...record.map,
        legendArea: [
          {x: 1, y: 1},
          {x: 2, y: 2},
        ],
      },
      base: {
        ...record.base,
        legendArea: [
          {x: 10, y: 20},
          {x: 60, y: 90},
        ],
      },
    })

    const area = container.querySelector(
      '[aria-label="Sugeneruota legenda"] rect'
    )!
    expect(
      ['x', 'y', 'width', 'height'].map((name) => area.getAttribute(name))
    ).toEqual(['10', '20', '50', '70'])
  })

  test('hides the uploaded picture on request', async () => {
    await render()

    await click(container.querySelector('input[type="checkbox"]')!)

    expect(images()).toEqual([SVG_URL])
  })

  test('zooms the map', async () => {
    await render()
    const svg = () => container.querySelector<SVGElement>('.map-canvas__svg')!

    await click(container.querySelector('[aria-label="Artinti"]')!)

    expect(svg().style.width).toBe('120%')
  })

  test('exports the map without the zoom', async () => {
    const open = spyOn(window, 'open').mockReturnValue(null)
    const created: Blob[] = []
    spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      created.push(blob as Blob)
      return 'blob:x'
    })
    await render()

    await click(button('Eksportuoti SVG')!)

    expect(open).toHaveBeenCalledWith('blob:x', '_blank')
    const exported = await created[0]!.text()
    expect(exported).toContain(PHOTO_URL)
    expect(exported).not.toContain('max-height: 70vh')
  })

  test('lists the legend values with their regions', async () => {
    await render()

    expect(
      Array.from(container.querySelectorAll('tbody tr'), (row) =>
        Array.from(row.children, (cell) => cell.textContent)
      )
    ).toEqual([
      ['Vienas', 'Nida, Juodkrantė'],
      ['Du', 'Juodkrantė'],
      ['Trys', '—'],
    ])
  })

  test('shows the sources in their own box', async () => {
    await render({map: {...record.map, source: 'Atlasas\nArchyvas'}})

    const box = container.querySelector('.map-sources')!
    expect(box.querySelector('h2')?.textContent).toBe('Šaltiniai')
    expect(box.querySelectorAll('br')).toHaveLength(1)
  })

  test('says that the svg is loading', async () => {
    loadSvg = () => new Promise(() => {})
    await render()

    expect(container.textContent).toContain('Įkeliama…')
    expect(container.querySelector('.map-canvas__svg')).toBeNull()
  })

  test('says when the svg cannot be shown', async () => {
    loadSvg = async () => new Response('', {status: 404})
    await render()

    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Nepavyko įkelti SVG.'
    )
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3)
  })
})
