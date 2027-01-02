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
import {MapViewer} from 'src/routes/map/MapView.tsx'
import type {MapPageRecord} from 'src/routes/map/getMapViewParams.ts'
import {pathPoints} from 'src/routes/map/pathPoints.ts'
import {openDirectLink} from 'test/openDirectLink.ts'
import {slideTo} from 'test/slideTo.ts'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path id="r_1" d="M0 0h10v10z"/><path id="r_2" d="M50 50h10v10z"/><path id="r_3" d="M80 80h10v10z"/>
</svg>`
const SVG_URL = 'https://example.com/a.svg'
const PHOTO_URL = 'https://example.com/p.png'

const record: MapPageRecord = {
  id: 'map00001',
  details: {
    editedAt: Date.UTC(2026, 4, 17, 12),
    author: 'Rasa Rasaitė, VU',
    isPublished: true,
    canEdit: false,
  },
  map: {
    name: '**Tarmės**',
    mapCode: 'LKA-I-014',
    source: '',
    tags: ['Fonetika', 'Dvibalsiai'],
    photoUrl: PHOTO_URL,
    showNoData: false,
    transform: {xOffset: 0, yOffset: 0, scaleX: 1, scaleY: 1, rotation: 0},
    legends: [
      {
        id: 'leg00001',
        label: '**Vienas**',
        color: '#ff0000',
        regions: ['reg00001', 'reg00002'],
      },
      {id: 'leg00002', label: 'Du', color: '#00ff00', regions: ['reg00002']},
    ],
  },
  base: {
    svgUrl: SVG_URL,
    regions: [
      {id: 'reg00001', code: 'r_1', name: 'Nida'},
      {id: 'reg00002', code: 'r_2', name: 'Juodkrantė'},
      {id: 'reg00003', code: 'r_3', name: 'Preila'},
    ],
  },
}

let container: HTMLDivElement
let root: Root
let loadSvg: () => Promise<Response>
let requests: {url: string; method?: string}[]

const render = async (
  map: Partial<MapPageRecord['map']> = {},
  details: Partial<MapPageRecord['details']> = {}
) => {
  await act(async () =>
    root.render(
      <MapViewer
        {...record}
        map={{...record.map, ...map}}
        details={{...record.details, ...details}}
      />
    )
  )
  await act(async () => Bun.sleep(5))
}
const one = (selector: string) => container.querySelector(selector)
const text = (selector: string) =>
  Array.from(container.querySelectorAll(selector), (node) => node.textContent)
const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (b) => b.textContent === label || b.getAttribute('aria-label') === label
  )!
const click = (element: Element, init: MouseEventInit = {}) =>
  act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, ...init}))
  })
const region = (name: string) =>
  Array.from(container.querySelectorAll('.map-canvas__svg g > path')).find(
    (path) => path.querySelector('title')?.textContent === name
  )!
const images = () =>
  Array.from(container.querySelectorAll('image'), (image) =>
    image.getAttribute('href')
  )

const slider = () =>
  container.querySelector<HTMLInputElement>('input[type="range"]')!
const slide = (value: number) => slideTo(slider(), value)
const generatedOpacity = () =>
  one('.map-canvas__generated')?.getAttribute('opacity') ?? '1'

beforeEach(() => {
  loadSvg = async () => new Response(SVG)
  requests = []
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

describe('MapView', () => {
  test('heads the map with its code, tags and name', async () => {
    await render()

    expect(one('.map-viewer__code')?.textContent).toBe('LKA-I-014')
    expect(one('.map-viewer__tags')?.textContent).toBe('Fonetika · Dvibalsiai')
    expect(one('h1 strong')?.textContent).toBe('Tarmės')
  })

  test('leaves out a missing code and tags', async () => {
    await render({mapCode: '', tags: []})

    expect(one('.map-viewer__breadcrumb')).toBeNull()
  })

  test('draws the generated map without the photo or an inner legend', async () => {
    await render()

    expect(images()).toEqual([SVG_URL])
    expect(one('foreignObject')).toBeNull()
    expect(region('Nida').getAttribute('fill')).toBe('#ff0000')
    expect(slider().value).toBe('0')
    expect(one('.photo-slider__value')?.textContent).toBe('0%')
    expect(generatedOpacity()).toBe('1')
  })

  test.each([
    [33, '0.33', '0.7'],
    [50, '0.5', '0.55'],
    [100, '1', '0.1'],
  ])(
    'fades the generated map into the photo at %d%%',
    async (value, photo, generated) => {
      await render()

      await slide(value)

      expect(images()).toEqual([PHOTO_URL, SVG_URL])
      expect(one(`image[href="${PHOTO_URL}"]`)?.getAttribute('opacity')).toBe(
        photo
      )
      expect(generatedOpacity()).toBe(generated)
      expect(region('Nida').getAttribute('fill-opacity')).toBe('1')
      expect(one('.photo-slider__value')?.textContent).toBe(`${value}%`)
    }
  )

  test('keeps the regions clickable over the photo', async () => {
    await render()

    await slide(100)
    await click(region('Nida'))

    expect(one('.map-viewer__point-name')?.textContent).toBe('Nida')
    expect(one('.map-canvas__generated .map-canvas__outline')).toBeNull()
    expect(one('.map-canvas__outline')).not.toBeNull()
  })

  test('marks the map once the photo prevails', async () => {
    await render()
    const isPhoto = () =>
      one('.map-canvas__svg')!.classList.contains('map-canvas__svg--photo')

    await slide(49)
    expect(isPhoto()).toBe(false)

    await slide(50)
    expect(isPhoto()).toBe(true)
  })

  test('has no slider for a map without a photo', async () => {
    await render({photoUrl: ''})

    expect(one('input[type="range"]')).toBeNull()
    expect(images()).toEqual([SVG_URL])
  })

  test('zooms both views', async () => {
    await render()
    const width = (selector: string) =>
      container.querySelector<HTMLElement>(selector)!.style.width

    await click(button('Artinti'))
    expect(width('.map-canvas__svg')).toBe('120%')
    expect(one('.zoom__value')?.textContent).toBe('120%')
    await slide(100)
    expect(width('.map-canvas__svg')).toBe('120%')
    await click(button('Tolinti'))
    await click(button('Tolinti'))
    expect(width('.map-canvas__svg')).toBe('80%')
    await click(button('Atstatyti mastelį'))
    expect(width('.map-canvas__svg')).toBe('100%')
  })

  test('counts the regions of every legend value', async () => {
    await render()

    expect(text('.map-viewer__legend-label')).toEqual(['Vienas', 'Du'])
    expect(text('.map-viewer__count')).toEqual(['2', '1'])
  })

  test('asks to pick a point', async () => {
    await render()

    expect(one('.map-viewer__point')?.textContent).toContain(
      'Spustelk punktą žemėlapyje.'
    )
  })

  test('shows the values of the picked point', async () => {
    await render()

    await click(region('Juodkrantė'))

    expect(one('.map-viewer__point-code')?.textContent).toBe('r_2')
    expect(one('.map-viewer__point-name')?.textContent).toBe('Juodkrantė')
    expect(one('.map-viewer__point')?.textContent).toContain('Reikšmės:')
    expect(text('.map-viewer__value')).toEqual(['Vienas', 'Du'])
    expect(region('Juodkrantė').getAttribute('aria-current')).toBe('true')

    await click(region('Preila'))

    expect(text('.map-viewer__value')).toEqual(['—'])
    expect(region('Juodkrantė').getAttribute('aria-current')).toBeNull()
  })

  test('only outlines the picked point on the map, above its neighbours', async () => {
    await render()

    await click(region('Nida'))

    const outline = one('.map-canvas__outline')!
    expect(outline.getAttribute('d')).toBe(region('Nida').getAttribute('d'))
    expect(outline.getAttribute('fill')).toBe('none')
    expect(outline.parentElement!.lastElementChild).toBe(outline)
    expect(one('.map-canvas__svg circle')).toBeNull()
    expect(one('foreignObject')).toBeNull()
  })

  test('outlines a point of several shapes without their shared border', async () => {
    loadSvg = async () =>
      new Response(
        SVG.replace(
          'd="M0 0h10v10z"/>',
          'd="M0 0h10v10h-10z"/><path id="r_1" d="M10 0h10v10h-10z"/>'
        )
      )
    await render()

    await click(region('Nida'))

    const borders = Array.from(
      container.querySelectorAll('.map-canvas__outline'),
      (path) => pathPoints(path.getAttribute('d')!)
    ).flat()
    const isShared = borders.some((line) =>
      line.some(
        (to, i) =>
          i > 0 &&
          line[i - 1]!.x === 10 &&
          to.x === 10 &&
          Math.abs(to.y - line[i - 1]!.y) > 1
      )
    )
    expect(borders.length).toBeGreaterThan(0)
    expect(isShared).toBe(false)
  })

  test('deselects the point when it is clicked again', async () => {
    await render()

    await click(region('Nida'))
    await click(region('Nida'))

    expect(one('.map-viewer__point-name')).toBeNull()
    expect(one('.map-canvas__outline')).toBeNull()
    expect(region('Nida').getAttribute('aria-current')).toBeNull()
  })

  test('deselects the point from the panel, also over the photo', async () => {
    await render()
    expect(button('Atžymėti')).toBeUndefined()

    await click(region('Nida'))
    await slide(100)
    await click(button('Atžymėti'))

    expect(one('.map-viewer__point-name')).toBeNull()
    expect(one('.map-canvas__outline')).toBeNull()
  })

  const legend = (label: string) =>
    Array.from(container.querySelectorAll('button')).find(
      (b) => b.querySelector('.map-viewer__legend-label')?.textContent === label
    )!
  const shownRegions = () =>
    text('.map-canvas__svg g > path title').filter(Boolean)
  const filterable = [
    ...record.map.legends,
    {
      id: 'leg00003',
      label: 'Trys',
      color: '#0000ff',
      regions: ['reg00003'],
    },
    {id: 'leg00004', label: 'Niekur', color: '#000000', regions: []},
  ]

  test('shows only the regions of the picked legend value', async () => {
    await render({legends: filterable})

    await click(legend('Vienas'))

    expect(legend('Vienas').getAttribute('aria-pressed')).toBe('true')
    expect(shownRegions()).toEqual(['Nida', 'Juodkrantė'])

    await click(legend('Vienas'))

    expect(legend('Vienas').getAttribute('aria-pressed')).toBe('false')
    expect(shownRegions()).toEqual(['Nida', 'Juodkrantė', 'Preila'])
  })

  test('shows the regions that have all the picked values', async () => {
    await render({legends: filterable})

    await click(legend('Vienas'))
    await click(legend('Du'))

    expect(shownRegions()).toEqual(['Juodkrantė'])
    expect(region('Juodkrantė').getAttribute('fill')).toBe(
      'url(#stripe-leg00001-leg00002)'
    )
  })

  test('does not let pick values that no region has together', async () => {
    await render({legends: filterable})
    const disabled = () =>
      ['Vienas', 'Du', 'Trys', 'Niekur'].map((label) => legend(label).disabled)

    expect(disabled()).toEqual([false, false, false, true])

    await click(legend('Vienas'))
    expect(disabled()).toEqual([false, false, true, true])

    await click(legend('Vienas'))
    await click(legend('Trys'))
    expect(disabled()).toEqual([true, true, false, true])
  })

  test('counts the regions each value would leave in the combination', async () => {
    await render({legends: filterable})
    const counts = () => text('.map-viewer__count')

    expect(counts()).toEqual(['2', '1', '1', '0'])

    await click(legend('Vienas'))
    expect(counts()).toEqual(['2', '1', '0', '0'])

    await click(legend('Du'))
    expect(counts()).toEqual(['1', '1', '0', '0'])
  })

  test('deselects a region that the legend hides', async () => {
    await render({legends: filterable})

    await click(region('Nida'))
    await click(legend('Vienas'))
    expect(one('.map-viewer__point-name')?.textContent).toBe('Nida')

    await click(legend('Du'))
    expect(one('.map-viewer__point-name')).toBeNull()
    await click(legend('Du'))
    expect(one('.map-viewer__point-name')).toBeNull()
  })

  test('paints the regions of a single picked value solid', async () => {
    await render({legends: filterable})

    await click(legend('Vienas'))

    expect(region('Nida').getAttribute('fill')).toBe('#ff0000')
    expect(region('Juodkrantė').getAttribute('fill')).toBe('#ff0000')
    expect(one('pattern')).toBeNull()

    await click(legend('Vienas'))

    expect(region('Juodkrantė').getAttribute('fill')).toBe(
      'url(#stripe-leg00001-leg00002)'
    )
  })

  test('stripes only the picked values', async () => {
    await render({
      legends: [
        ...record.map.legends,
        {
          id: 'leg00003',
          label: 'Trys',
          color: '#0000ff',
          regions: ['reg00002'],
        },
      ],
    })

    await click(legend('Trys'))
    await click(legend('Vienas'))

    expect(region('Juodkrantė').getAttribute('fill')).toBe(
      'url(#stripe-leg00001-leg00003)'
    )
    expect(container.querySelectorAll('pattern')).toHaveLength(1)
  })

  test('shows all values of a clicked region while one is picked', async () => {
    await render()

    await click(legend('Du'))
    await click(region('Juodkrantė'))

    expect(text('.map-viewer__value')).toEqual(['Vienas', 'Du'])
  })

  test('ends the legend with the regions without data and stripes them', async () => {
    await render({showNoData: true})

    expect(text('.map-viewer__legend-label')).toEqual([
      'Vienas',
      'Du',
      'Nėra duomenų',
    ])
    expect(text('.map-viewer__count')).toEqual(['2', '1', '1'])
    expect(region('Preila').getAttribute('fill')).toBe('url(#stripe-no-data)')
    expect(region('Preila').getAttribute('fill-opacity')).toBe('1')
    expect(one('pattern#stripe-no-data')).not.toBeNull()
  })

  test('has no row for no data when every region is painted', async () => {
    await render({showNoData: true, legends: filterable})

    expect(legend('Nėra duomenų')).toBeUndefined()
    expect(one('pattern#stripe-no-data')).toBeNull()
  })

  test('has no row or stripes for no data when it is turned off', async () => {
    await render({showNoData: false})

    expect(legend('Nėra duomenų')).toBeUndefined()
    expect(region('Preila').getAttribute('fill')).toBe('transparent')
  })

  test('shows only the regions without data when they are picked', async () => {
    await render({showNoData: true})
    await click(region('Nida'))

    await click(legend('Nėra duomenų'))

    expect(shownRegions()).toEqual(['Preila'])
    expect(region('Preila').getAttribute('fill')).toBe('url(#stripe-no-data)')
    expect(one('.map-viewer__point-name')).toBeNull()
    expect(legend('Vienas').disabled).toBe(true)

    await click(region('Preila'))
    expect(text('.map-viewer__value')).toEqual(['—'])

    await click(legend('Nėra duomenų'))
    expect(shownRegions()).toEqual(['Nida', 'Juodkrantė', 'Preila'])
  })

  const link = (label: string) =>
    Array.from(container.querySelectorAll('a'))
      .find((a) => a.textContent === label)
      ?.getAttribute('href')

  test('shows the author and the edit date', async () => {
    await render()

    expect(text('.map-viewer__term')).toEqual(['Autorius:', 'Redaguota:'])
    expect(text('.map-viewer__fact')).toEqual([
      'Rasa Rasaitė, VU',
      '2026-05-17',
    ])
  })

  test('shows a dash without author info', async () => {
    for (const author of [null, '']) {
      await render({}, {author})

      expect(text('.map-viewer__fact')[0]).toBe('—')
    }
  })

  test('has no editor actions for simple users', async () => {
    await render()

    expect(link('Redaguoti')).toBeUndefined()
    expect(link('Kopijuoti')).toBeUndefined()
    expect(link('Grįžti į sąrašą')).toBeUndefined()
    expect(button('Ištrinti')).toBeUndefined()
    expect(button('Veiksmai')).toBeUndefined()
    expect(container.textContent).not.toContain('Paskelbtas')
  })

  test('shows editor actions and publication to editors', async () => {
    await render({}, {canEdit: true})

    expect(link('Redaguoti')).toBeUndefined()
    await click(button('Veiksmai'))

    expect(link('Redaguoti')).toBe('/map/map00001/edit')
    expect(link('Kopijuoti')).toBe('/map/map00001/copy')
    expect(button('Ištrinti')).toBeDefined()
    expect(text('.map-viewer__term').at(-1)).toBe('Paskelbtas:')
    expect(text('.map-viewer__fact').at(-1)).toBe('Taip')

    await render({}, {canEdit: true, isPublished: false})

    expect(text('.map-viewer__fact').at(-1)).toBe('Ne')
  })

  test('opens the actions like the share popup and closes them', async () => {
    await render({}, {canEdit: true})
    const toggle = button('Veiksmai') as HTMLButtonElement
    const menu = () => one('[role="dialog"][aria-label="Veiksmai"]')
    expect(toggle.getAttribute('aria-haspopup')).toBe('dialog')

    await click(toggle)
    expect(menu()).not.toBeNull()
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))
    })
    expect(menu()).toBeNull()
    expect(toggle.getAttribute('aria-expanded')).toBe('false')

    await click(toggle)
    await act(async () => {
      document.body.dispatchEvent(new Event('pointerdown', {bubbles: true}))
    })
    expect(menu()).toBeNull()
  })

  test('returns to the list after deleting the map', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(true)
    const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
    await render({}, {canEdit: true})

    await click(button('Veiksmai'))
    await click(button('Ištrinti'))

    expect(confirm.mock.calls[0]![0]).toContain('„Tarmės“')
    expect(requests.at(-1)).toEqual({url: '/map/map00001', method: 'DELETE'})
    expect(assign).toHaveBeenCalledWith('/map/list')
  })

  test('shows the sources in their own box', async () => {
    await render({source: 'Atlasas\nhttps://example.com/atlas'})

    const box = one('.map-sources')!
    expect(box.querySelector('h2')?.textContent).toBe('Šaltiniai')
    expect(box.querySelectorAll('br')).toHaveLength(1)
    expect(box.querySelector('a')?.getAttribute('href')).toBe(
      'https://example.com/atlas'
    )
  })

  test('draws the source svg over opaque regions', async () => {
    await render()

    const layer = one(`image[href="${SVG_URL}"]`)!.closest('[pointer-events]')!
    expect(layer.getAttribute('pointer-events')).toBe('none')
    expect(layer.getAttribute('opacity')).toBe('1')
    expect(
      region('Nida').compareDocumentPosition(layer) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(region('Nida').getAttribute('fill-opacity')).toBe('1')
    expect(region('Preila').getAttribute('fill-opacity')).toBe('0')
  })

  test('says that the svg is loading', async () => {
    loadSvg = () => new Promise(() => {})
    await render()

    expect(container.textContent).toContain('Įkeliama…')
    expect(one('.map-canvas__svg')).toBeNull()
  })

  test('still offers the photo when the svg cannot be shown', async () => {
    loadSvg = async () => new Response('', {status: 404})
    await render()

    expect(one('[role="alert"]')?.textContent).toBe('Nepavyko įkelti SVG.')
    expect(one('.map-viewer__photo')).toBeNull()
    await slide(1)
    expect(one('.map-viewer__photo')).not.toBeNull()
  })
})

test('shares the shown map', async () => {
  await render()

  expect(
    Array.from(container.querySelectorAll('.share-buttons a'), (link) =>
      link.getAttribute('href')
    )
  ).toEqual(['/map/map00001/svg', '/map/map00001/json'])
  expect(await openDirectLink(container)).toBe('/map/map00001')
})
