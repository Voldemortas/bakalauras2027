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
import MapNew, {MapWizard} from 'src/routes/map/MapNew.tsx'
import type {MapBase, MapRecord} from 'src/routes/map/mapDraft.ts'
import {pathPoints} from 'src/routes/map/pathPoints.ts'
import {
  MapDraftProvider,
  useMapDraft,
  type MapDraft,
} from 'src/routes/map/useMapDraft.tsx'
import {setURL} from 'test/setURL.ts'
import {slideTo} from 'test/slideTo.ts'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path id="r_1" d="M0 0h10v10z"/><path id="r_2" d="M50 50h10v10z"/>
</svg>`

const base: MapBase = {
  id: 'base0001',
  name: 'Lietuva',
  svgUrl: 'https://example.com/a.svg',
  points: [
    {label: 'A', x: 0, y: 0},
    {label: 'B', x: 100, y: 0},
    {label: 'C', x: 0, y: 100},
  ],
  regions: [
    {id: 'reg00001', code: '1', name: 'Nida'},
    {id: 'reg00002', code: '2', name: 'Juodkrantė'},
  ],
  legendArea: null,
  specialCharacters: '',
}
const other: MapBase = {
  ...base,
  id: 'base0002',
  name: 'Latvija',
  svgUrl: 'https://example.com/b.svg',
}

let container: HTMLDivElement
let root: Root
let posted: unknown[]
let saveResponse: () => Response

beforeEach(() => {
  posted = []
  saveResponse = () => Response.json({id: 'map00001'}, {status: 201})
  spyOn(globalThis, 'fetch').mockImplementation((async (
    url: string,
    init?: RequestInit
  ) => {
    if (init?.method !== 'POST') return new Response(SVG)
    posted.push(JSON.parse(init.body as string))
    return saveResponse()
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

let current: MapDraft

function Probe() {
  current = useMapDraft().draft
  return null
}

const render = async (bases = [base, other]) => {
  await act(async () =>
    root.render(
      <MapDraftProvider bases={bases}>
        <MapWizard />
        <Probe />
      </MapDraftProvider>
    )
  )
  await settle()
}

const settle = () => act(async () => Bun.sleep(5))

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((b) =>
    b.textContent?.includes(text)
  )!

const click = (target: string | Element, init: MouseEventInit = {}) =>
  act(async () => {
    const element = typeof target === 'string' ? button(target) : target
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, ...init}))
  })

const type = async (selector: string, value: string) => {
  const element = container.querySelector(selector) as HTMLInputElement
  const prototype = Object.getPrototypeOf(element)
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(
      element,
      value
    )
    element.dispatchEvent(new Event('input', {bubbles: true}))
    element.dispatchEvent(new Event('change', {bubbles: true}))
  })
}

const pickBase = async (id = base.id) => {
  await type('select[aria-label="Pagrindas"]', id)
  await settle()
}

const rect = (left: number, top: number, size: number) => () =>
  ({left, top, width: size, height: size}) as DOMRect

const svg = () => {
  const element = container.querySelector('.map-canvas__svg') as SVGSVGElement
  element.getBoundingClientRect = rect(0, 0, 100)
  return element
}

const regions = () =>
  Array.from(container.querySelectorAll<SVGPathElement>('path[data-region]'))

const pointer = (
  type: 'pointerdown' | 'pointerover' | 'pointerup',
  target: EventTarget,
  buttons = 1
) =>
  act(async () => {
    target.dispatchEvent(
      new PointerEvent(type, {bubbles: true, button: 0, buttons})
    )
  })

const press = async (element: Element) => {
  await pointer('pointerdown', element)
  await pointer('pointerup', element, 0)
}

const pickTool = (
  name:
    | 'Stumdymas'
    | 'Teptukas'
    | 'Trintukas'
    | 'Stebuklinga lazdelė'
    | 'Lasas'
    | 'Daugiakampis'
) => click(container.querySelector(`[aria-label="${name}"]`)!)

const openPainting = async () => {
  await click('Dažymas')
  await pickTool('Teptukas')
}

const toolName = () =>
  container.querySelector('.map-paint__workspace strong')?.textContent

const drawPolygon = async (corners: readonly (readonly [number, number])[]) => {
  await click(container.querySelector('[aria-label="Daugiakampis"]')!)
  for (const [x, y] of corners) {
    await click(svg(), {clientX: x, clientY: y})
  }
  await act(async () => {
    svg().dispatchEvent(new MouseEvent('dblclick', {bubbles: true}))
  })
}

const AROUND_FIRST = [
  [1, 1],
  [20, 1],
  [20, 20],
  [1, 20],
] as const

const AROUND_BOTH = [
  [1, 1],
  [90, 1],
  [90, 90],
  [1, 90],
] as const

const placeRegions = () => {
  regions()[0]!.getBoundingClientRect = rect(0, 0, 10)
  regions()[1]!.getBoundingClientRect = rect(50, 50, 10)
}

const paintFirst = async () => {
  await openPainting()
  await press(regions()[0]!)
}

describe('MapNew without bases', () => {
  test('has no progression', async () => {
    await render([])

    expect(container.textContent).toContain('Pagrindų dar nėra.')
    const steps =
      container.querySelectorAll<HTMLButtonElement>('.step-bar__button')
    expect(Array.from(steps).every((step) => step.disabled)).toBe(true)
  })

  test('useMapDraft needs its provider', () => {
    expect(() => useMapDraft()).toThrow()
  })
})

describe('MapNew', () => {
  test('shows the save button from the start and what is missing', async () => {
    await render()

    expect(button('Išsaugoti').disabled).toBe(true)
    expect(
      container.querySelector('.save-bar__problems')?.textContent
    ).toContain('Pasirink pagrindą.')
    expect(container.querySelector('.save-bar__status')).toBeNull()
  })

  test('cannot continue until a base is picked', async () => {
    await render()
    expect(button('Pirmyn').disabled).toBe(true)

    await pickBase()

    expect(button('Pirmyn').disabled).toBe(false)
    expect(container.querySelector('image')?.getAttribute('href')).toBe(
      base.svgUrl
    )
  })

  test('says when the base svg cannot be loaded', async () => {
    spyOn(globalThis, 'fetch').mockImplementation(
      (async () => new Response('', {status: 404})) as unknown as typeof fetch
    )
    await render()
    await pickBase()

    expect(container.textContent).toContain('Nepavyko įkelti SVG.')
    expect(button('Pirmyn').disabled).toBe(true)
  })

  test('aligns the base to the photo by its calibration points', async () => {
    await render()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')

    for (const [label, x, y] of [
      ['A', 10, 20],
      ['B', 60, 20],
      ['C', 10, 70],
    ] as const) {
      const point = Array.from(
        container.querySelectorAll('.map-adjust__point-name')
      ).find((element) => element.textContent === label)!
      if (!point.hasAttribute('aria-current')) await click(point)
      await click(svg(), {clientX: x, clientY: y})
    }

    expect(current.transform).toEqual({
      xOffset: 10,
      yOffset: 20,
      scaleX: 0.5,
      scaleY: 0.5,
      rotation: 0,
    })

    await click('Atstatyti taškus')
    expect(current.transform.scaleX).toBe(1)
  })

  test('resets one point and accepts manual transform values', async () => {
    await render()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')
    await click(svg(), {clientX: 10, clientY: 20})

    await click(container.querySelector('.point-list__action')!)
    expect(current.alignmentPoints[0]!.overlay).toEqual({x: 0, y: 0})

    const field = 'input[name="rotation"]'
    await type(field, '5')
    expect(current.transform.rotation).toBe(5)
    await type('input[name="scaleX"]', '0')
    await type(field, '')
    expect(current.transform.scaleX).not.toBe(0)
    expect(current.transform.rotation).toBe(5)
  })

  test('starts empty on every load and stores nothing', async () => {
    localStorage.clear()
    const load = async () => {
      await act(async () => root.unmount())
      root = createRoot(container)
      await act(async () =>
        root.render(<MapNew bases={[base]} tagHints={[]} />)
      )
    }
    await load()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')

    await load()

    expect(
      (container.querySelector('input[type="url"]') as HTMLInputElement).value
    ).toBe('')
    expect((container.querySelector('select') as HTMLSelectElement).value).toBe(
      ''
    )
    expect(localStorage.length).toBe(0)
  })

  test('asks before a base change loses painting', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(false)
    await render()
    await pickBase()
    await paintFirst()
    await click('1. Įkėlimas')

    await pickBase(other.id)
    expect(current.baseId).toBe(base.id)

    confirm.mockReturnValue(true)
    await pickBase(other.id)
    expect(current).toMatchObject({baseId: other.id, painted: {}})
  })

  test('edits legend values and the legend area', async () => {
    await render()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')
    await click('Pirmyn')

    await type('.map-legend__value-input', 'Vienas')
    await click('Pridėti reikšmę')
    expect(current.legends).toHaveLength(2)
    await type('input[type="color"]', '#123456')
    expect(current.legends[0]!.color).toBe('#123456')

    expect(container.querySelector('.map-legend__char')).toBeNull()

    const source = container.querySelector('.map-legend__source') as HTMLElement
    source.getBoundingClientRect = rect(0, 0, 100)
    await click(source, {clientX: 10, clientY: 10})
    await act(async () => {
      source.dispatchEvent(
        new MouseEvent('mousemove', {bubbles: true, clientX: 30, clientY: 30})
      )
    })
    expect(container.querySelector('.map-legend__overlay rect')).not.toBeNull()
    const picker = source.closest<HTMLElement>('.map-legend__viewport')!
    expect(picker.dataset.pan).toBe('ready')
    await click(container.querySelector('[aria-label="Artinti"]')!)
    expect(source.style.width).toContain('1.2')
    await click(source, {clientX: 30, clientY: 40})
    expect(current.legendArea).toHaveLength(2)

    await click('Atstatyti taškus')
    expect(current.legendArea).toEqual([])
    expect(
      container.querySelector<HTMLElement>('.map-legend__source')!.style.width
    ).toBe('calc(min(900px, 100%) * 1)')
  })

  test('offers the special characters of the base', async () => {
    await render([{...base, specialCharacters: '◌̀ æ'}])
    await pickBase()
    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', 'a')

    await click(container.querySelector('.map-legend__char')!)

    expect(current.name).toBe('a\u0300')
    expect(
      Array.from(
        container.querySelectorAll('.map-legend__char'),
        (char) => char.textContent
      )
    ).toEqual(['◌̀', 'æ'])
  })

  const loadPhoto = (
    naturalWidth: number,
    naturalHeight: number,
    selector = '.map-legend__probe'
  ) =>
    act(async () => {
      const probe = container.querySelector(selector)!
      Object.defineProperties(probe, {
        naturalWidth: {value: naturalWidth, configurable: true},
        naturalHeight: {value: naturalHeight, configurable: true},
      })
      probe.dispatchEvent(new Event('load'))
    })

  test.each([
    [400, 200, 'map-legend__rows', '40 20 80 60'],
    [200, 400, 'map-legend__columns', '20 40 40 120'],
  ])(
    'lays out a %d by %d photo legend by the shape of its area',
    async (width, height, layout, viewBox) => {
      await render()
      await pickBase()
      await type('input[type="url"]', 'https://example.com/p.png')
      await click('Pirmyn')
      const source = container.querySelector(
        '.map-legend__source'
      ) as HTMLElement
      source.getBoundingClientRect = rect(0, 0, 100)
      await click(source, {clientX: 10, clientY: 10})
      await click(source, {clientX: 30, clientY: 40})

      await loadPhoto(width, height)

      const crop = container.querySelector('.map-legend__crop')!
      expect(crop.getAttribute('viewBox')).toBe(viewBox)
      expect(crop.closest(`.${layout}`)).not.toBeNull()
      expect(crop.querySelector('image')?.getAttribute('width')).toBe(
        String(width)
      )
    }
  )

  test('keeps a nearly square area in columns, sized before selection', async () => {
    await render()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')
    await click('Pirmyn')
    await loadPhoto(3904, 2888, '.map-legend__image')
    const source = container.querySelector('.map-legend__source') as HTMLElement
    source.getBoundingClientRect = rect(0, 0, 100)

    await click(source, {clientX: 1, clientY: 59})
    await click(source, {clientX: 27, clientY: 94})

    const crop = container.querySelector('.map-legend__crop')!
    expect(crop.closest('.map-legend__columns')).not.toBeNull()
    expect(crop.querySelector('image')?.getAttribute('width')).toBe('3904')
  })

  test('paints and unpaints regions', async () => {
    await render()
    await pickBase()
    await paintFirst()
    const legend = current.legends[0]!
    expect(current.painted).toEqual({reg00001: [legend.id]})

    await pickTool('Trintukas')
    await press(regions()[0]!)
    expect(current.painted).toEqual({})

    await click('Pažymėti visus')
    expect(Object.keys(current.painted)).toHaveLength(2)
    await click('Nužymėti visus')
    expect(current.painted).toEqual({})
  })

  test('asks before changing a partial selection', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(false)
    await render()
    await pickBase()
    await paintFirst()

    await click('Pažymėti visus')

    expect(confirm).toHaveBeenCalled()
    expect(Object.keys(current.painted)).toEqual(['reg00001'])
  })

  test('zooms the painting and still selects by polygon', async () => {
    await render()
    await pickBase()
    await openPainting()
    const zoomIn = container.querySelector('[aria-label="Artinti"]')!

    await click(zoomIn)

    expect(
      container.querySelector('.workspace__canvas .map-canvas__svg')
    ).not.toBeNull()
    expect(svg().style.width).toBe('120%')

    const canvas = svg()
    canvas.getBoundingClientRect = rect(-10, -10, 120)
    regions()[0]!.getBoundingClientRect = rect(-10, -10, 12)
    regions()[1]!.getBoundingClientRect = rect(50, 50, 12)
    await click(container.querySelector('[aria-label="Daugiakampis"]')!)
    for (const [x, y] of [
      [-8, -8],
      [14, -8],
      [14, 14],
      [-8, 14],
    ] as const) {
      await click(canvas, {clientX: x, clientY: y})
    }
    const loop = () => container.querySelector('.map-paint__loop')
    expect(loop()?.getAttribute('points')).toBe(
      '1.667,1.667 20,1.667 20,20 1.667,20'
    )

    await click(canvas, {clientX: -8, clientY: -8})

    expect(container.querySelector('.region-search__loop')?.textContent).toBe(
      'Kilpa aktyvi → 1 regionas (1)'
    )
    expect(loop()).toBeNull()
  })

  test('paints in the legend colors, under the lines of the base', async () => {
    await render()
    await pickBase()
    await paintFirst()

    const painted = container.querySelector(
      '.map-paint__region:not([fill="transparent"])'
    )!
    expect(painted.getAttribute('fill-opacity')).toBe('1')
    const lines = container.querySelector(
      `.map-canvas__svg image[href="${base.svgUrl}"]`
    )!
    expect(
      painted.compareDocumentPosition(lines) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(lines.closest('[pointer-events="none"]')).not.toBeNull()
  })

  test('starts painting half way between the base and the photo', async () => {
    await render()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')
    await click('Dažymas')
    const slider = () =>
      container.querySelector<HTMLInputElement>('input[type="range"]')!
    const photo = () =>
      container.querySelector(
        '.map-canvas__svg image[href="https://example.com/p.png"]'
      )
    const generated = () =>
      container.querySelector('.map-canvas__generated')!.getAttribute('opacity')

    expect(slider().value).toBe('50')
    expect(photo()?.getAttribute('opacity')).toBe('0.5')
    expect(generated()).toBe('0.55')

    await slideTo(slider(), 100)
    expect(photo()?.getAttribute('opacity')).toBe('1')
    expect(generated()).toBe('0.1')

    await slideTo(slider(), 0)
    expect(photo()).toBeNull()
    expect(generated()).toBe('1')
  })

  test('has no photo slider for painting without a photo', async () => {
    await render()
    await pickBase()
    await click('Dažymas')

    expect(container.querySelector('input[type="range"]')).toBeNull()
  })

  test.each([
    ['Dažymas', 1],
    ['Peržiūra', 1],
  ] as const)(
    'shows the whole base and the photo in %s',
    async (step, basePosition) => {
      await render()
      await pickBase()
      await type('input[type="url"]', 'https://example.com/p.png')
      await click(step)

      const layers = Array.from(
        container.querySelectorAll('.map-canvas__svg image'),
        (image) => image.getAttribute('href')
      )
      expect(layers).toHaveLength(2)
      expect(layers.indexOf(base.svgUrl)).toBe(basePosition)
      expect(
        container
          .querySelector('.map-canvas__svg g image')
          ?.parentElement?.getAttribute('transform')
      ).toContain('translate(0 0)')
    }
  )

  test('gives new legend values the palette colours in order', async () => {
    await render()
    await pickBase()
    await click('Pirmyn')

    for (let i = 0; i < 14; i++) await click('Pridėti reikšmę')

    const colors = current.legends.map((legend) => legend.color)
    expect(colors).toEqual([
      '#a51d2d',
      '#c64600',
      '#e5a50a',
      '#26a269',
      '#1a5fb4',
      '#613583',
      '#63452c',
      '#f66151',
      '#ffbe6f',
      '#f9f06b',
      '#8ff0a4',
      '#99c1f1',
      '#dc8add',
      '#cdab8f',
      '#a51d2d',
    ])
  })

  test('gives a new legend value a colour that is not in use', async () => {
    await render()
    await pickBase()
    await click('Pirmyn')
    await click('Pridėti reikšmę')

    await click('Pašalinti')
    await click('Pridėti reikšmę')

    expect(current.legends.map((legend) => legend.color)).toEqual([
      '#c64600',
      '#a51d2d',
    ])
  })

  test('asks before removing a painted value, naming the region count', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(false)
    await render()
    await pickBase()
    await paintFirst()
    await click('Pavadinimas ir legenda')
    const {legends, painted} = current

    await click('Pašalinti')

    expect(confirm).toHaveBeenCalledWith(
      'Ši reikšmė bus pašalinta iš 1 regiono. Tęsti?'
    )
    expect(current).toMatchObject({legends, painted})

    await openPainting()
    await click('Pažymėti visus')
    confirm.mockReturnValue(true)
    await click('Pažymėti visus')
    confirm.mockReturnValue(false)
    await click('Pavadinimas ir legenda')
    await click('Pašalinti')
    expect(confirm).toHaveBeenLastCalledWith(
      'Ši reikšmė bus pašalinta iš 2 regionų. Tęsti?'
    )
  })

  test('removes an unpainted value without asking', async () => {
    const confirm = spyOn(window, 'confirm')
    await render()
    await pickBase()
    await click('Pavadinimas ir legenda')

    await click('Pašalinti')

    expect(confirm).not.toHaveBeenCalled()
    expect(current.legends).toEqual([])
  })

  test('forgets the paint of a removed legend value', async () => {
    spyOn(window, 'confirm').mockReturnValue(true)
    await render()
    await pickBase()
    await paintFirst()
    await click('Pavadinimas ir legenda')

    await click('Pašalinti')

    expect(current).toMatchObject({legends: [], painted: {}})
    await openPainting()
    expect(container.textContent).toContain('Pirmiausia pridėk legendos')
  })

  test('previews the painting and exports it', async () => {
    const open = spyOn(window, 'open').mockReturnValue(null)
    const created: Blob[] = []
    spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      created.push(blob as Blob)
      return 'blob:x'
    })
    await render()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')
    await click('Pavadinimas ir legenda')
    await click('Pridėti reikšmę')
    await paintFirst()
    await click('Reikšmė 2')
    await press(regions()[0]!)
    await click('Peržiūra')

    expect(container.textContent).toContain('1 / 2')
    expect(container.querySelector('pattern')).not.toBeNull()
    const preview = container.querySelector<HTMLElement>(
      '.map-preview__viewport'
    )!
    expect(preview.dataset.pan).toBe('ready')
    await click(container.querySelector('[aria-label="Artinti"]')!)
    expect(preview.querySelector('svg')!.style.width).toBe('120%')
    await click('Eksportuoti SVG')

    expect(open).toHaveBeenCalledWith('blob:x', '_blank')
    const exported = await created[0]!.text()
    expect(exported).toContain('<svg')
    expect(exported).toContain('https://example.com/p.png')

    await click(container.querySelector('input[type="checkbox"]')!)
    expect(
      Array.from(container.querySelectorAll('image'), (image) =>
        image.getAttribute('href')
      )
    ).toEqual([base.svgUrl])
  })

  test('previews the regions without data only when they are shown', async () => {
    await render()
    await pickBase()
    await paintFirst()
    await click('Peržiūra')
    const stripes = () =>
      container.querySelectorAll('[fill="url(#stripe-no-data)"]').length

    expect(stripes()).toBe(1)
    expect(container.textContent).toContain('Nėra duomenų')
    expect(container.textContent).toContain('1 / 2')

    await click('Pavadinimas ir legenda')
    await click(container.querySelector('input[name="showNoData"]')!)
    await click('Peržiūra')

    expect(stripes()).toBe(0)
    expect(container.textContent).not.toContain('Nėra duomenų')
  })

  test('saves the map and opens its page', async () => {
    const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
    await render()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')
    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', 'Tarmės')
    await type('.map-legend__value-input', 'Vienas')
    await paintFirst()
    await click('Išsaugojimas')
    await click(container.querySelector('input[type="checkbox"]')!)
    await type('input[name="mapCode"]', 'K-1')
    await type('textarea[name="source"]', 'Atlasas')
    await type('input[name="tag"]', 'tarmės')
    await click('Pridėti žymą')

    await click('Išsaugoti')

    expect(posted).toEqual([
      {
        name: 'Tarmės',
        baseId: base.id,
        photoUrl: 'https://example.com/p.png',
        isPublished: false,
        showNoData: true,
        mapCode: 'K-1',
        source: 'Atlasas',
        tags: ['tarmės'],
        transform: {
          xOffset: 0,
          yOffset: 0,
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
        },
        alignmentPoints: base.points.map(({label, x, y}) => ({
          label,
          base: {x, y},
          overlay: {x, y},
        })),
        legendArea: null,
        legends: [{label: 'Vienas', color: '#a51d2d', regions: ['reg00001']}],
      },
    ])
    expect(assign).toHaveBeenCalledWith('/map/map00001')
    expect(button('Saugoma…').disabled).toBe(true)
  })

  test('does not save an incomplete map', async () => {
    await render()
    await pickBase()
    await click('Išsaugojimas')

    expect(button('Išsaugoti').disabled).toBe(true)
    expect(container.textContent).toContain('Įrašyk pavadinimą.')
  })

  test.each([
    [
      () => Response.json({errors: ['Blogai.']}, {status: 400}),
      'Nepavyko išsaugoti. Blogai.',
    ],
    [
      () => new Response('', {status: 404}),
      'Nepavyko išsaugoti. Baigėsi prisijungimo sesija – prisijunk kitoje kortelėje ir bandyk dar kartą.',
    ],
    [
      () => new Response('', {status: 500}),
      'Nepavyko išsaugoti. Serverio klaida (500).',
    ],
    [
      () => {
        throw new TypeError('offline')
      },
      'Nepavyko išsaugoti. Nepavyko pasiekti serverio.',
    ],
  ])('keeps the draft when saving fails %#', async (respond, message) => {
    saveResponse = respond
    await render()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')
    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', 'Tarmės')
    await type('.map-legend__value-input', 'Vienas')
    await click('Išsaugojimas')

    await click('Išsaugoti')

    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      message
    )
    expect(current.name).toBe('Tarmės')
  })

  const leaves = () => {
    const event = new Event('beforeunload', {cancelable: true})
    window.dispatchEvent(event)
    return !event.defaultPrevented
  }

  test('warns before leaving only when there is a draft to lose', async () => {
    await render()
    expect(leaves()).toBe(true)

    await pickBase()
    expect(leaves()).toBe(false)
  })

  test('does not warn when leaving after a save', async () => {
    let couldLeave = false
    spyOn(window.location, 'assign').mockImplementation(() => {
      couldLeave = leaves()
    })
    await render()
    await pickBase()
    await type('input[type="url"]', 'https://example.com/p.png')
    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', 'Tarmės')
    await type('.map-legend__value-input', 'Vienas')
    await click('Išsaugojimas')

    await click('Išsaugoti')

    expect(couldLeave).toBe(true)
  })
})

describe('MapNew from a copy', () => {
  const copy: MapRecord['map'] = {
    name: 'Tarmės',
    baseId: base.id,
    photoUrl: 'https://example.com/p.png',
    isPublished: false,
    showNoData: false,
    mapCode: 'K-1',
    source: 'Atlasas',
    tags: ['tarmės'],
    transform: {xOffset: 1, yOffset: 2, scaleX: 1, scaleY: 1, rotation: 3},
    alignmentPoints: [{label: 'A', base: {x: 0, y: 0}, overlay: {x: 7, y: 8}}],
    legendArea: [
      {x: 10, y: 10},
      {x: 20, y: 30},
    ],
    legends: [
      {
        id: 'leg00001',
        label: 'Vienas',
        color: '#ff0000',
        regions: ['reg00001'],
      },
      {id: 'leg00002', label: 'Du', color: '#00ff00', regions: ['reg00002']},
    ],
  }

  const renderCopy = async (bases = [base, other]) => {
    await act(async () =>
      root.render(<MapNew bases={bases} tagHints={[]} copy={copy} />)
    )
    await settle()
  }

  const field = (selector: string) =>
    container.querySelector(selector) as HTMLInputElement

  const save = async () => {
    await click('Išsaugojimas')
    await click('Išsaugoti')
  }

  const leaves = () => {
    const event = new Event('beforeunload', {cancelable: true})
    window.dispatchEvent(event)
    return !event.defaultPrevented
  }

  test.each([
    [
      'Nepavyko įkelti SVG.',
      () => Promise.resolve(new Response('', {status: 404})),
    ],
    ['Dar įkeliamas pagrindo SVG.', () => new Promise<Response>(() => {})],
  ])('cannot be saved without its base: %s', async (problem, respond) => {
    spyOn(globalThis, 'fetch').mockImplementation(
      respond as unknown as typeof fetch
    )
    await renderCopy()

    expect(button('Išsaugoti').disabled).toBe(true)
    expect(container.querySelector('.save-bar__problems')?.textContent).toBe(
      problem
    )
  })

  test('opens the legend of the address once the SVG arrives', async () => {
    window.history.replaceState(null, '', '#legend')
    await renderCopy()

    expect(window.location.hash).toBe('#legend')
    expect(container.querySelector('.map-legend__value-input')).not.toBeNull()
  })

  test.each(['#legend', '#painting', '#save'])(
    'leaves %s of the address when the SVG fails',
    async (hash) => {
      spyOn(globalThis, 'fetch').mockImplementation(
        (async () => new Response('', {status: 404})) as unknown as typeof fetch
      )
      window.history.replaceState(null, '', hash)
      await renderCopy()

      expect(window.location.hash).toBe('#adjust')
      expect(container.textContent).toContain('Nepavyko įkelti SVG.')
      expect(container.textContent).not.toContain('Įkeliama…')
    }
  )

  test('saves the copied values as a new map', async () => {
    const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
    await renderCopy()

    expect(container.querySelector('h1')?.textContent).toBe('Naujas žemėlapis')
    expect(field('select').value).toBe(base.id)
    expect(field('select').disabled).toBe(false)
    expect(leaves()).toBe(true)
    await save()

    expect(posted).toEqual([
      {
        ...copy,
        legends: copy.legends.map(({label, color, regions}) => ({
          label,
          color,
          regions,
        })),
      },
    ])
    expect(assign).not.toHaveBeenCalled()
  })

  test('becomes the editor of the new map on the same window', async () => {
    const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
    const requests: string[] = []
    spyOn(globalThis, 'fetch').mockImplementation((async (
      url: string,
      init?: RequestInit
    ) => {
      if (!init?.method) return new Response(SVG)
      requests.push(`${init.method} ${url}`)
      return init.method === 'POST'
        ? Response.json({id: 'map00001'}, {status: 201})
        : new Response(null, {status: 204})
    }) as unknown as typeof fetch)
    const before = window.location.href
    setURL('http://localhost/map/old00001/copy')
    await renderCopy()
    await click('Pavadinimas ir legenda')

    await click('Išsaugoti')

    expect(window.location.pathname).toBe('/map/map00001/edit')
    expect(window.location.hash).toBe('#legend')
    expect(assign).not.toHaveBeenCalled()
    expect(container.querySelector('h1')?.textContent).toBe(
      'Redaguojama: Tarmės'
    )
    expect(document.title).toBe('Tarmės – Kalbinių žemėlapių sistema')
    expect(container.querySelector('.save-bar__status')?.textContent).toBe(
      'Išsaugota.'
    )
    expect(leaves()).toBe(true)

    await type('.map-legend__name', 'Naujas')
    await click('Išsaugoti')

    expect(requests).toEqual(['POST /map/new', 'PUT /map/map00001'])
    await click('Įkėlimas ir derinimas')
    expect(field('select').disabled).toBe(true)
    setURL(before)
  })

  test('does not move a copied point by a stray click', async () => {
    await renderCopy()

    await click(svg(), {clientX: 40, clientY: 40})

    expect(container.querySelector('circle')?.getAttribute('cx')).toBe('7')
  })

  test('restores the copied alignment, not the base points', async () => {
    await renderCopy()
    await type('input[name="rotation"]', '10')

    await click('Atstatyti taškus')

    expect(field('input[name="rotation"]').value).toBe('3')
    expect(container.querySelector('circle')?.getAttribute('cx')).toBe('7')
  })

  test('restores the base points after another base is picked', async () => {
    spyOn(window, 'confirm').mockReturnValue(true)
    await renderCopy()
    await pickBase(other.id)
    await type('input[name="rotation"]', '10')

    await click('Atstatyti taškus')

    expect(field('input[name="rotation"]').value).toBe('0')
    expect(container.querySelector('circle')?.getAttribute('cx')).toBe('0')
  })

  test('does not ask to pick another base when there are none', async () => {
    await renderCopy([])

    expect(container.textContent).toContain('Pagrindų dar nėra.')
    expect(container.textContent).not.toContain('nebepaskelbtas')
  })

  test('drops only the base work when the base is no longer published', async () => {
    await renderCopy([other])

    expect(container.textContent).toContain(
      'Kopijuojamo žemėlapio pagrindas nebepaskelbtas'
    )
    expect(field('select').value).toBe('')
    expect(field('input[type="url"]').value).toBe(copy.photoUrl)

    await pickBase(other.id)
    expect(container.textContent).not.toContain('nebepaskelbtas')
    await save()

    expect(posted[0]).toMatchObject({
      name: copy.name,
      baseId: other.id,
      mapCode: copy.mapCode,
      tags: copy.tags,
      transform: {xOffset: 0, yOffset: 0, scaleX: 1, scaleY: 1, rotation: 0},
      legends: [
        {label: 'Vienas', regions: []},
        {label: 'Du', regions: []},
      ],
    })
  })
})

describe('MapNew palette', () => {
  const open = async () => {
    await render()
    await pickBase()
    await click('Pavadinimas ir legenda')
    await click('Pridėti reikšmę')
    await openPainting()
  }

  const values = () =>
    Array.from(
      container.querySelectorAll('.palette__value'),
      (value) => value.textContent
    )

  const counter = () =>
    container.querySelector('.palette__counter')?.textContent

  const fill = () => regions()[0]!.getAttribute('fill')

  const eye = (label: string) =>
    click(container.querySelector(`[aria-label="${label}"]`)!)

  const paintBoth = async () => {
    await press(regions()[0]!)
    await click('Reikšmė 2')
    await press(regions()[0]!)
  }

  test('counts the regions of every value and the painted ones', async () => {
    await open()
    expect(values()).toEqual(['Reikšmė 10', 'Reikšmė 20'])
    expect(counter()).toBe('0 / 2')

    await paintBoth()

    expect(values()).toEqual(['Reikšmė 11', 'Reikšmė 21'])
    expect(counter()).toBe('1 / 2')
    expect(button('Reikšmė 2').getAttribute('aria-pressed')).toBe('true')
  })

  test('hides a value from the map without changing the painting', async () => {
    await open()
    await paintBoth()
    const [first, second] = current.legends
    expect(fill()).toContain('url(#stripe-')

    await eye('Slėpti Reikšmė 1')
    expect(fill()).toBe(second!.color)
    expect(container.querySelector('pattern')).toBeNull()

    await eye('Slėpti Reikšmė 2')
    expect(regions()[0]!.getAttribute('fill-opacity')).toBe('0')

    expect(current.painted).toEqual({reg00001: [first!.id, second!.id]})
    expect(values()).toEqual(['Reikšmė 11', 'Reikšmė 21'])
    expect(counter()).toBe('1 / 2')

    await eye('Rodyti Reikšmė 1')
    await eye('Rodyti Reikšmė 2')
    expect(fill()).toContain('url(#stripe-')
  })

  test('neither paints nor erases a hidden value', async () => {
    await open()
    await press(regions()[0]!)
    const painted = current.painted
    await eye('Slėpti Reikšmė 1')

    await press(regions()[1]!)
    await pickTool('Trintukas')
    await press(regions()[0]!)

    expect(current.painted).toEqual(painted)
    expect(container.textContent).toContain('Aktyvi reikšmė paslėpta')
    expect(
      ['Pažymėti visus', 'Nužymėti visus'].map((name) => button(name).disabled)
    ).toEqual([true, true])

    await eye('Rodyti Reikšmė 1')
    await press(regions()[0]!)
    expect(current.painted).toEqual({})
  })

  test('disables a hidden value in the manual panel', async () => {
    await open()
    await eye('Slėpti Reikšmė 1')
    await type('input[type="search"]', 'nida')
    await act(async () => {
      container
        .querySelector<HTMLFormElement>('form[role="search"]')!
        .requestSubmit()
    })
    await click('1 · Nida')

    expect(
      Array.from(
        container.querySelectorAll<HTMLInputElement>(
          '.region-search__values input'
        ),
        (box) => box.disabled
      )
    ).toEqual([true, false])
  })

  test('keeps hidden values when replacing', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(true)
    await open()
    await press(regions()[0]!)
    await eye('Slėpti Reikšmė 1')
    await click('Reikšmė 2')
    await click('Pilnas')

    await press(regions()[0]!)
    await click('Pažymėti visus')

    const [first, second] = current.legends
    expect(current.painted.reg00001).toEqual([first!.id, second!.id])
    expect(confirm).not.toHaveBeenCalledWith(
      'Kitos legendos reikšmės bus pašalintos iš regionų. Tęsti?'
    )
  })

  test('explains both modes for the active tool', async () => {
    await open()
    const hints = () => [button('Dalinis').title, button('Pilnas').title]
    const brush = [
      'Prideda pasirinktą reikšmę, kitos lieka',
      'Palieka tik pasirinktą reikšmę',
    ]
    const eraser = [
      'Pašalina pasirinktą reikšmę, kitos lieka',
      'Pašalina visas reikšmes',
    ]
    expect(hints()).toEqual(brush)

    await pickTool('Trintukas')
    expect(hints()).toEqual(eraser)

    await pickTool('Lasas')
    expect(hints()).toEqual(brush)
  })

  test('erases every visible value when replacing', async () => {
    await open()
    await paintBoth()
    await click('Pilnas')
    await pickTool('Trintukas')

    await press(regions()[0]!)

    expect(current.painted).toEqual({})
  })

  test('keeps hidden values when erasing in replace mode', async () => {
    await open()
    await paintBoth()
    await eye('Slėpti Reikšmė 1')
    await click('Pilnas')
    await pickTool('Trintukas')

    await press(regions()[0]!)

    expect(current.painted).toEqual({reg00001: [current.legends[0]!.id]})
  })

  test.each([
    ['the eraser', () => press(regions()[0]!)],
    ['erasing all', () => click('Nužymėti visus')],
  ])(
    'erases visible values in full mode with %s while the active one is hidden',
    async (_, erase) => {
      spyOn(window, 'confirm').mockReturnValue(true)
      await open()
      await paintBoth()
      await click('Pilnas')
      await pickTool('Trintukas')
      await eye('Slėpti Reikšmė 2')
      expect(container.textContent).not.toContain('Aktyvi reikšmė paslėpta')

      await erase()

      expect(current.painted).toEqual({reg00001: [current.legends[1]!.id]})
    }
  )

  test('asks before erasing the values of all regions', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(false)
    await open()
    await paintBoth()
    await click('Pilnas')

    await click('Nužymėti visus')
    expect(confirm).toHaveBeenCalledWith(
      'Visos legendos reikšmės bus pašalintos iš regionų. Tęsti?'
    )
    expect(current.painted.reg00001).toHaveLength(2)

    confirm.mockReturnValue(true)
    await click('Nužymėti visus')
    expect(current.painted).toEqual({})
  })

  test('names the eye button without the formatting marks', async () => {
    await open()
    await click('Pavadinimas ir legenda')
    await type('.map-legend__value-input', '**Vie**nas')
    await openPainting()

    const button = container.querySelector('[aria-label="Slėpti Vienas"]')

    expect(button?.getAttribute('title')).toBe('Slėpti Vienas')
  })

  test('removes the other values of a painted region when replacing', async () => {
    await open()
    await click('Pilnas')

    await paintBoth()

    expect(current.painted).toEqual({reg00001: [current.legends[1]!.id]})
  })

  test('asks before replacing the values of all regions', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(false)
    await open()
    await press(regions()[0]!)
    await click('Reikšmė 2')
    await click('Pilnas')
    const [first, second] = current.legends

    await click('Pažymėti visus')
    expect(current.painted).toEqual({reg00001: [first!.id]})

    confirm.mockReturnValue(true)
    await click('Pažymėti visus')
    expect(current.painted).toEqual({
      reg00001: [second!.id],
      reg00002: [second!.id],
    })
  })

  test('keeps other values when toggling in the manual panel', async () => {
    await open()
    await press(regions()[0]!)
    await click('Pilnas')
    await type('input[type="search"]', 'nida')
    await act(async () => {
      container
        .querySelector<HTMLFormElement>('form[role="search"]')!
        .requestSubmit()
    })
    await click('1 · Nida')

    await click(container.querySelectorAll('.region-search__values input')[1]!)

    expect(current.painted.reg00001).toHaveLength(2)
  })
})

describe('MapNew brush and eraser', () => {
  const open = async () => {
    await render()
    await pickBase()
    await click('Pavadinimas ir legenda')
    await click('Pridėti reikšmę')
    await openPainting()
  }

  const drag = async () => {
    await pointer('pointerdown', svg())
    await pointer('pointerover', regions()[0]!)
    await pointer('pointerover', regions()[1]!)
    await pointer('pointerup', window, 0)
  }

  test('has one active tool, named above the map', async () => {
    await open()
    await click('Pavadinimas ir legenda')
    await click('Dažymas')
    const pressed = () =>
      Array.from(
        container.querySelectorAll('.toolbar [aria-pressed="true"]'),
        (tool) => tool.getAttribute('aria-label')
      )
    expect(toolName()).toBe('Stumdymas')
    expect(pressed()).toEqual(['Stumdymas'])

    await pickTool('Teptukas')
    expect(toolName()).toBe('Teptukas')
    expect(pressed()).toEqual(['Teptukas'])

    await pickTool('Trintukas')
    expect(toolName()).toBe('Trintukas')
    expect(pressed()).toEqual(['Trintukas'])

    await pickTool('Daugiakampis')
    expect(toolName()).toBe('Daugiakampis')
    expect(pressed()).toEqual(['Daugiakampis'])

    await pickTool('Lasas')
    expect(toolName()).toBe('Lasas')
    expect(pressed()).toEqual(['Lasas'])
  })

  test('pans instead of painting until another tool is picked', async () => {
    await open()
    await pickTool('Stumdymas')
    const viewport = container.querySelector<HTMLElement>(
      '.map-paint .workspace__canvas'
    )!

    await drag()
    await press(regions()[0]!)

    expect(current.painted).toEqual({})
    expect(viewport.dataset.pan).toBe('ready')
    expect(container.querySelector('.map-paint__region--clickable')).toBeNull()

    await pickTool('Teptukas')
    expect(viewport.dataset.pan).toBeUndefined()
  })

  test('pans with the middle button whichever tool is picked', async () => {
    await open()
    const viewport = container.querySelector<HTMLElement>(
      '.map-paint .workspace__canvas'
    )!
    const map = viewport.querySelector('svg')!

    for (const tool of [
      'Stumdymas',
      'Teptukas',
      'Trintukas',
      'Stebuklinga lazdelė',
      'Lasas',
      'Daugiakampis',
    ] as const) {
      await pickTool(tool)
      map.style.translate = ''
      const move = (type: string, target: EventTarget, x: number) =>
        act(async () => {
          target.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              button: 1,
              buttons: 4,
              clientX: x,
            })
          )
        })

      await move('pointerdown', regions()[0]!, 0)
      await move('pointermove', window, 30)
      await move('pointerup', window, 30)

      expect(map.style.translate).not.toBe('')
    }
    expect(current.painted).toEqual({})
  })

  test('paints and erases by dragging over regions', async () => {
    await open()
    const id = current.legends[0]!.id

    await drag()
    expect(current.painted).toEqual({reg00001: [id], reg00002: [id]})

    await pickTool('Trintukas')
    await drag()
    expect(current.painted).toEqual({})
  })

  test('does not paint by hovering or after the button is released', async () => {
    await open()

    await pointer('pointerover', regions()[0]!, 0)
    await pointer('pointerdown', svg())
    await pointer('pointerup', window, 0)
    await pointer('pointerover', regions()[0]!)

    expect(current.painted).toEqual({})
  })

  test('erases only the active value', async () => {
    await open()
    const [first, second] = current.legends
    await press(regions()[0]!)
    await click('Reikšmė 2')
    await press(regions()[0]!)
    expect(current.painted.reg00001).toEqual([first!.id, second!.id])

    await pickTool('Trintukas')
    await press(regions()[0]!)

    expect(current.painted).toEqual({reg00001: [first!.id]})
  })

  test('keeps the stripe order when brushing a value again', async () => {
    await open()
    const [first, second] = current.legends
    await press(regions()[0]!)
    await click('Reikšmė 2')
    await press(regions()[0]!)

    await click('Reikšmė 1')
    await press(regions()[0]!)

    expect(current.painted.reg00001).toEqual([first!.id, second!.id])
  })

  test('replaces the other values while dragging', async () => {
    await open()
    await drag()
    await click('Reikšmė 2')
    await click('Pilnas')

    await drag()

    const id = current.legends[1]!.id
    expect(current.painted).toEqual({reg00001: [id], reg00002: [id]})
  })
})

describe('MapNew undo and redo', () => {
  const open = async () => {
    await render()
    await pickBase()
    await click('Pavadinimas ir legenda')
    await click('Pridėti reikšmę')
    await openPainting()
  }

  const history = (name: 'Atšaukti' | 'Pakartoti') =>
    container.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!

  const disabled = () => [
    history('Atšaukti').disabled,
    history('Pakartoti').disabled,
  ]

  const undo = () => click(history('Atšaukti'))
  const redo = () => click(history('Pakartoti'))

  const drag = async () => {
    await pointer('pointerdown', regions()[0]!)
    await pointer('pointerover', regions()[1]!)
    await pointer('pointerup', window, 0)
  }

  test('has nothing to undo or redo at first', async () => {
    await open()

    expect(disabled()).toEqual([true, true])
  })

  test('takes a brush stroke as one step', async () => {
    await open()
    await drag()
    const painted = current.painted

    await undo()
    expect(current.painted).toEqual({})
    expect(disabled()).toEqual([true, false])

    await redo()
    expect(current.painted).toEqual(painted)
    expect(disabled()).toEqual([false, true])
  })

  test('takes every stroke as its own step', async () => {
    await open()
    await press(regions()[0]!)
    await press(regions()[1]!)

    await undo()

    expect(Object.keys(current.painted)).toEqual(['reg00001'])
    expect(disabled()).toEqual([false, false])
  })

  test('takes a bulk change as one step', async () => {
    await open()
    await click('Pažymėti visus')
    await click(history('Atšaukti'))

    expect(current.painted).toEqual({})
    expect(disabled()).toEqual([true, false])
  })

  test('clears the redo steps after a new change', async () => {
    await open()
    await press(regions()[0]!)
    await undo()

    await press(regions()[1]!)

    expect(disabled()).toEqual([false, true])
  })

  test('adds no step when nothing changes', async () => {
    await open()
    await press(regions()[0]!)
    await press(regions()[1]!)
    await undo()

    await press(regions()[0]!)

    expect(disabled()).toEqual([false, false])
  })

  test('keeps the steps while another window is open', async () => {
    await open()
    await press(regions()[0]!)
    await click('Peržiūra')
    await openPainting()

    await undo()

    expect(current.painted).toEqual({})
  })

  test('does not bring back a removed legend value', async () => {
    spyOn(window, 'confirm').mockReturnValue(true)
    await open()
    const first = current.legends[0]!.id
    await press(regions()[0]!)
    await click('Reikšmė 2')
    await press(regions()[1]!)
    await click('Pavadinimas ir legenda')
    await click(container.querySelectorAll('.map-legend__remove')[1]!)
    await openPainting()

    await undo()

    expect(current.painted).toEqual({})
    expect(disabled()).toEqual([true, false])
    await redo()
    expect(current.painted).toEqual({reg00001: [first]})
    expect(disabled()).toEqual([false, true])
  })

  test('keeps the redo order after a legend value is removed', async () => {
    spyOn(window, 'confirm').mockReturnValue(true)
    await open()
    const first = current.legends[0]!.id
    await press(regions()[0]!)
    await click('Reikšmė 2')
    await press(regions()[1]!)
    await click('Reikšmė 1')
    await press(regions()[1]!)
    await pickTool('Trintukas')
    await press(regions()[0]!)
    await undo()
    await undo()
    await undo()
    await click('Pavadinimas ir legenda')
    await click(container.querySelectorAll('.map-legend__remove')[1]!)
    await openPainting()
    expect(current.painted).toEqual({reg00001: [first]})

    await redo()
    expect(current.painted).toEqual({reg00001: [first], reg00002: [first]})

    await redo()
    expect(current.painted).toEqual({reg00002: [first]})
    expect(disabled()).toEqual([false, true])
  })

  test('takes a manual change of several regions as one step', async () => {
    await open()
    await click('Daug regionų')
    await type('input[type="search"]', 'nida; juod')
    await act(async () => {
      container
        .querySelector<HTMLFormElement>('form[role="search"]')!
        .requestSubmit()
    })
    await click('Pažymėti visus rastus')
    await click(container.querySelector('.region-search__values input')!)
    expect(Object.keys(current.painted)).toEqual(['reg00001', 'reg00002'])

    await undo()

    expect(current.painted).toEqual({})
    expect(disabled()).toEqual([true, false])
  })

  test('forgets the steps when the base changes', async () => {
    spyOn(window, 'confirm').mockReturnValue(true)
    await open()
    await press(regions()[0]!)
    await click('Įkėlimas ir derinimas')
    await pickBase(other.id)
    await openPainting()

    expect(disabled()).toEqual([true, true])
  })
})

describe('MapNew manual region editing', () => {
  const search = async (query: string) => {
    await type('input[type="search"]', query)
    await act(async () => {
      container
        .querySelector<HTMLFormElement>('form[role="search"]')!
        .requestSubmit()
    })
  }

  const results = () =>
    Array.from(
      container.querySelectorAll('.region-search__result'),
      (result) => result.textContent
    )

  const selection = () =>
    container.querySelector('.region-search__name')?.textContent

  const outlined = () =>
    Array.from(container.querySelectorAll('.map-paint__outline'), (path) =>
      path.getAttribute('d')
    )

  const valueBoxes = () =>
    Array.from(
      container.querySelectorAll<HTMLInputElement>(
        '.region-search__values input'
      )
    )

  const open = async () => {
    await render()
    await pickBase()
    await openPainting()
  }

  test('lists matches and selects only the chosen one', async () => {
    await open()
    expect(selection()).toBeUndefined()

    await search('d')

    expect(results()).toEqual(['1 · Nida', '2 · Juodkrantė'])
    expect(selection()).toBeUndefined()

    await click('2 · Juodkrantė')

    expect(selection()).toBe('2 · Juodkrantė')
    expect(results()).toEqual([])
    expect(outlined()).toEqual(['M50 50h10v10z'])
  })

  test('says when nothing is found', async () => {
    await open()

    await search('zzz')

    expect(container.textContent).toContain('Regionų nerasta.')
  })

  test('hides stale matches once the query changes', async () => {
    await open()
    await search('nid')

    await type('input[type="search"]', 'ni')

    expect(results()).toEqual([])
    expect(container.textContent).not.toContain('Regionų nerasta.')
  })

  test('moves backwards and forwards by code', async () => {
    await open()
    await search('1')
    await click('1 · Nida')

    expect(button('Ankst.').disabled).toBe(true)
    await click('Kitas')

    expect(selection()).toBe('2 · Juodkrantė')
    expect(button('Kitas').disabled).toBe(true)
    await click('Ankst.')

    expect(selection()).toBe('1 · Nida')
  })

  test('paints and unpaints any legend value of the region', async () => {
    await open()
    await click('Pavadinimas ir legenda')
    await click('Pridėti reikšmę')
    await openPainting()
    await search('nida')
    await click('1 · Nida')
    const [first, second] = current.legends

    await click(valueBoxes()[1]!)
    await click(valueBoxes()[0]!)

    expect(current.painted).toEqual({reg00001: [second!.id, first!.id]})
    expect(valueBoxes().map((box) => box.checked)).toEqual([true, true])

    await click(valueBoxes()[1]!)

    expect(current.painted).toEqual({reg00001: [first!.id]})
    expect(valueBoxes().map((box) => box.checked)).toEqual([true, false])
  })

  describe('of several regions', () => {
    const options = () =>
      Array.from(
        container.querySelectorAll<HTMLInputElement>(
          '.region-search__results input'
        )
      )

    const picked = () =>
      Array.from(
        container.querySelectorAll('.region-search__picked-item'),
        (item) => item.getAttribute('aria-label')
      )

    const openMultiple = async () => {
      await open()
      await click('Daug regionų')
    }

    const pickBoth = async () => {
      await search('nida; juod')
      await click(options()[0]!)
      await click(options()[1]!)
    }

    test('lists the variants of every term and keeps the chosen', async () => {
      await openMultiple()

      await search('nida; juod; zzz')

      expect(results()).toEqual(['1 · Nida', '2 · Juodkrantė'])
      expect(container.textContent).toContain('Nerasta: zzz')
      expect(outlined()).toEqual([])

      await click(options()[1]!)

      expect(options().map((box) => box.checked)).toEqual([false, true])
      expect(outlined()).toEqual(['M50 50h10v10z'])
      expect(button('Kitas')).toBeUndefined()
      expect(button('Ankst.')).toBeUndefined()

      await search('nida')
      await click(options()[0]!)

      expect(picked()).toEqual([
        'Pašalinti 1 · Nida',
        'Pašalinti 2 · Juodkrantė',
      ])
      expect(outlined()).toHaveLength(2)
    })

    test('chooses all found, keeping earlier picks', async () => {
      await openMultiple()
      expect(button('Pažymėti visus rastus')).toBeUndefined()
      await search('nida')
      await click(options()[0]!)
      await search('juod')

      await click('Pažymėti visus rastus')

      expect(picked()).toEqual([
        'Pašalinti 1 · Nida',
        'Pašalinti 2 · Juodkrantė',
      ])
      expect(options().map((box) => box.checked)).toEqual([true])
      expect(button('Pažymėti visus rastus').disabled).toBe(true)
    })

    test('removes chosen regions one by one or all at once', async () => {
      await openMultiple()
      await pickBoth()

      await click(options()[0]!)
      expect(picked()).toEqual(['Pašalinti 2 · Juodkrantė'])

      await click(options()[0]!)
      await click(container.querySelector('[aria-label="Pašalinti 1 · Nida"]')!)
      expect(picked()).toEqual(['Pašalinti 2 · Juodkrantė'])

      await click('Atžymėti visus')
      expect(picked()).toEqual([])
      expect(valueBoxes()).toEqual([])
    })

    test('paints and unpaints all chosen regions', async () => {
      await openMultiple()
      await pickBoth()
      const value = current.legends[0]!.id

      await click(valueBoxes()[0]!)
      expect(current.painted).toEqual({reg00001: [value], reg00002: [value]})
      expect(valueBoxes()[0]!.checked).toBe(true)

      await click(valueBoxes()[0]!)
      expect(current.painted).toEqual({})
    })

    const shareValueWithOne = async () => {
      await openMultiple()
      await search('nida')
      await click(options()[0]!)
      await click(valueBoxes()[0]!)
      await search('juod')
      await click(options()[0]!)
    }

    test('keeps a partly shared value if not confirmed', async () => {
      const confirm = spyOn(window, 'confirm').mockReturnValue(false)
      await shareValueWithOne()

      await click(valueBoxes()[0]!)

      expect(confirm).toHaveBeenCalledTimes(1)
      expect(Object.keys(current.painted)).toEqual(['reg00001'])
      expect(valueBoxes()[0]!.checked).toBe(false)
      expect(valueBoxes()[0]!.indeterminate).toBe(true)
    })

    test('shows a partly shared value and completes it', async () => {
      spyOn(window, 'confirm').mockReturnValue(true)
      await shareValueWithOne()

      expect(valueBoxes()[0]!.checked).toBe(false)
      expect(valueBoxes()[0]!.indeterminate).toBe(true)

      await click(valueBoxes()[0]!)

      expect(Object.keys(current.painted).sort()).toEqual([
        'reg00001',
        'reg00002',
      ])
      expect(valueBoxes()[0]!.indeterminate).toBe(false)
    })

    test('keeps each view its own selection', async () => {
      await open()
      await search('nida')
      await click('1 · Nida')
      await click('Daug regionų')
      expect(outlined()).toEqual([])

      await search('juod')
      await click(options()[0]!)
      await click('Vienas regionas')

      expect(selection()).toBe('1 · Nida')
      expect(outlined()).toEqual(['M0 0h10v10z'])

      await click('Daug regionų')

      expect(picked()).toEqual(['Pašalinti 2 · Juodkrantė'])
    })
  })
})

describe('MapNew selection', () => {
  const open = async () => {
    await render()
    await pickBase()
    await openPainting()
    placeRegions()
  }

  const loopText = () =>
    container.querySelector('.region-search__loop')?.textContent

  const loop = () => container.querySelector('.map-paint__loop')

  const picked = () =>
    Array.from(
      container.querySelectorAll('.region-search__picked-item'),
      (item) => item.getAttribute('aria-label')
    )

  const valueBox = () =>
    container.querySelector<HTMLInputElement>('.region-search__values input')!

  const move = (
    type: 'pointermove' | 'pointerup' | 'pointercancel',
    x = 0,
    y = 0
  ) =>
    act(async () => {
      window.dispatchEvent(
        new PointerEvent(type, {bubbles: true, clientX: x, clientY: y})
      )
    })

  const lasso = async (
    corners: readonly (readonly [number, number])[],
    end: 'pointerup' | 'pointercancel' = 'pointerup'
  ) => {
    await pickTool('Lasas')
    const [first, ...rest] = corners
    await act(async () => {
      svg().dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          button: 0,
          clientX: first![0],
          clientY: first![1],
        })
      )
    })
    for (const [x, y] of rest) await move('pointermove', x, y)
    await move(end)
  }

  test.each([
    ['lasso', lasso],
    ['polygon', drawPolygon],
  ])('selects by %s without painting', async (_, draw) => {
    await open()

    await draw(AROUND_BOTH)

    expect(current.painted).toEqual({})
    expect(loopText()).toBe('Kilpa aktyvi → 2 regionai (1, 2)')
    expect(container.querySelectorAll('.map-paint__outline')).toHaveLength(2)
    expect(picked()).toEqual(['Pašalinti 1 · Nida', 'Pašalinti 2 · Juodkrantė'])
  })

  test('closes and selects the polygon as points are added', async () => {
    await open()
    await pickTool('Daugiakampis')
    const drawn = () => {
      const shape = container.querySelector('.map-paint__loop')!
      return [shape.tagName.toLowerCase(), shape.getAttribute('points')]
    }

    await click(svg(), {clientX: 1, clientY: 1})
    await click(svg(), {clientX: 20, clientY: 1})
    expect(loopText()).toBeUndefined()

    await click(svg(), {clientX: 10, clientY: 20})
    expect(drawn()).toEqual(['polygon', '1,1 20,1 10,20'])
    expect(loopText()).toBe('Kilpa aktyvi → 1 regionas (1)')

    await click(svg(), {clientX: 90, clientY: 30})
    await click(svg(), {clientX: 90, clientY: 90})
    await click(svg(), {clientX: 1, clientY: 90})
    expect(drawn()).toEqual(['polygon', '1,1 20,1 10,20 90,30 90,90 1,90'])
    expect(loopText()).toBe('Kilpa aktyvi → 2 regionai (1, 2)')
    expect(container.querySelectorAll('.map-paint__outline')).toHaveLength(2)
  })

  const shape = () => loop()?.getAttribute('points')
  const startPoint = () => container.querySelector('.map-paint__start')

  test.each([
    [
      'clicking the first point',
      () => click(svg(), {clientX: 2, clientY: 2, detail: 1}),
    ],
    [
      'a double click',
      () =>
        act(async () => {
          svg().dispatchEvent(new MouseEvent('dblclick', {bubbles: true}))
        }),
    ],
  ])('finishes the polygon by %s', async (_, finish) => {
    await open()
    await pickTool('Daugiakampis')
    for (const [x, y] of AROUND_FIRST) {
      await click(svg(), {clientX: x, clientY: y, detail: 1})
    }
    expect(startPoint()).not.toBeNull()

    expect(loop()?.getAttribute('stroke-dasharray')).toBeTruthy()

    await finish()

    expect(startPoint()).toBeNull()
    expect(loop()).toBeNull()

    await click(svg(), {clientX: 50, clientY: 50, detail: 1})
    expect(shape()).toBe('50,50')
  })

  test('adds no point for the second click of a double click', async () => {
    await open()
    await pickTool('Daugiakampis')

    await click(svg(), {clientX: 1, clientY: 1, detail: 1})
    await click(svg(), {clientX: 1, clientY: 1, detail: 2})

    expect(shape()).toBe('1,1')
  })

  test('shows a single selected region in its own view', async () => {
    await open()
    await click('Daug regionų')

    await lasso(AROUND_FIRST)

    expect(container.querySelector('.region-search__name')?.textContent).toBe(
      '1 · Nida'
    )
  })

  test('keeps the old selection after a cancelled or too short loop', async () => {
    await open()
    await lasso(AROUND_FIRST)

    await lasso(AROUND_BOTH, 'pointercancel')
    await lasso([[50, 50]])
    await lasso([
      [50, 50],
      [51, 50],
      [51, 51],
    ])
    await drawPolygon([
      [1, 1],
      [90, 90],
    ])
    await pickTool('Teptukas')

    expect(loopText()).toBe('Kilpa aktyvi → 1 regionas (1)')
  })

  test('keeps a finished selection outlined in the single view', async () => {
    await open()
    await lasso(AROUND_BOTH)

    await click('Vienas regionas')

    expect(loop()).toBeNull()
    expect(container.querySelectorAll('.map-paint__outline')).toHaveLength(2)
  })

  test('limits the brush and eraser to the selection', async () => {
    await open()
    await click('Pažymėti visus')
    await lasso(AROUND_FIRST)

    await pickTool('Trintukas')
    await press(regions()[0]!)
    await press(regions()[1]!)

    expect(Object.keys(current.painted)).toEqual(['reg00002'])
    expect(container.textContent).toContain('Veikia tik kilpos viduje (1 reg.)')

    await click('Išvalyti žymėjimą')
    await press(regions()[1]!)

    expect(current.painted).toEqual({})
    expect(loop()).toBeNull()
    expect(loopText()).toBeUndefined()
  })

  test('paints only the selected part of a brush stroke', async () => {
    await open()
    await lasso(AROUND_FIRST)
    await pickTool('Teptukas')

    await pointer('pointerdown', regions()[1]!)
    await pointer('pointerover', regions()[0]!)
    await pointer('pointerover', regions()[1]!)
    await pointer('pointerup', window, 0)

    expect(Object.keys(current.painted)).toEqual(['reg00001'])
  })

  test('draws the lasso as it is dragged', async () => {
    await open()
    await pickTool('Lasas')

    await act(async () => {
      svg().dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          button: 0,
          clientX: 1,
          clientY: 1,
        })
      )
    })
    await move('pointermove', 20, 1)
    await move('pointermove', 20, 20)

    expect(loop()?.tagName.toLowerCase()).toBe('polyline')
    expect(loop()?.getAttribute('points')).toBe('1,1 20,1 20,20')
    expect(loopText()).toBeUndefined()
    await move('pointerup')
    expect(loop()).toBeNull()
  })

  test.each([
    ['clicking the first point', {clientX: 1, clientY: 1}],
    ['adding a point', {clientX: 1, clientY: 80}],
  ])(
    'keeps a removed region out of the drawn polygon when %s',
    async (_, point) => {
      await open()
      await pickTool('Daugiakampis')
      for (const [x, y] of AROUND_BOTH) {
        await click(svg(), {clientX: x, clientY: y})
      }
      await click(container.querySelector('[aria-label="Pašalinti 1 · Nida"]')!)

      await click(svg(), point)

      expect(loopText()).toBe('Kilpa aktyvi → 1 regionas (2)')

      await click('Išvalyti žymėjimą')
      await drawPolygon(AROUND_BOTH)
      expect(loopText()).toBe('Kilpa aktyvi → 2 regionai (1, 2)')
    }
  )

  test('clears the region it showed in the single view', async () => {
    await open()
    await lasso(AROUND_FIRST)

    await click('Išvalyti žymėjimą')

    expect(container.querySelector('.region-search__name')).toBeNull()
    expect(container.querySelector('.map-paint__outline')).toBeNull()
  })

  test('keeps hand picked regions when clearing an unfinished loop', async () => {
    await open()
    await click('Daug regionų')
    await type('input[type="search"]', 'nida')
    await act(async () => {
      container
        .querySelector<HTMLFormElement>('form[role="search"]')!
        .requestSubmit()
    })
    await click('Pažymėti visus rastus')
    await pickTool('Daugiakampis')
    await click(svg(), {clientX: 50, clientY: 50})

    await click('Išvalyti žymėjimą')

    expect(loop()).toBeNull()
    expect(picked()).toEqual(['Pašalinti 1 · Nida'])
  })

  test('selects nothing by an empty loop', async () => {
    await open()

    await lasso([
      [20, 20],
      [30, 20],
      [30, 30],
    ])
    await pickTool('Teptukas')
    await press(regions()[0]!)

    expect(loopText()).toBe('Kilpa aktyvi → 0 regionų')
    expect(current.painted).toEqual({})
  })

  test('keeps the selection when values change', async () => {
    await open()
    await drawPolygon(AROUND_BOTH)

    await click(valueBox())
    expect(Object.keys(current.painted)).toEqual(['reg00001', 'reg00002'])
    expect(valueBox().checked).toBe(true)

    await click(container.querySelector('[aria-label="Slėpti Reikšmė 1"]')!)
    await click(valueBox())

    expect(loopText()).toBe('Kilpa aktyvi → 2 regionai (1, 2)')
  })

  test('drops regions removed from the list out of the selection', async () => {
    await open()
    await drawPolygon(AROUND_BOTH)

    await click(container.querySelector('[aria-label="Pašalinti 1 · Nida"]')!)
    expect(loopText()).toBe('Kilpa aktyvi → 1 regionas (2)')

    await click('Atžymėti visus')
    expect(loopText()).toBeUndefined()
    expect(loop()).toBeNull()
  })
})

describe('MapNew magic wand', () => {
  const open = async () => {
    await render([
      {
        ...base,
        regions: [...base.regions, {id: 'reg00003', code: '3', name: 'Preila'}],
      },
    ])
    await pickBase()
    await openPainting()
  }

  const wand = async (index: number) => {
    await pickTool('Stebuklinga lazdelė')
    await press(regions()[index]!)
  }

  const loopText = () =>
    container.querySelector('.region-search__loop')?.textContent

  const outlined = () =>
    container.querySelectorAll('.map-paint__outline').length

  beforeEach(() => {
    spyOn(globalThis, 'fetch').mockImplementation(
      (async () =>
        new Response(
          SVG.replace('M50 50h10v10z', 'M10 0h10v10h-10z').replace(
            '</svg>',
            '<path id="r_3" d="M50 50h10v10z"/></svg>'
          )
        )) as unknown as typeof fetch
    )
  })

  test('selects the connected area without painting or a loop', async () => {
    await open()

    await wand(0)

    expect(loopText()).toBe('Kilpa aktyvi → 2 regionai (1, 2)')
    expect(outlined()).toBe(2)
    expect(container.querySelector('.map-paint__loop')).toBeNull()
    expect(current.painted).toEqual({})

    await click('Vienas regionas')
    expect(outlined()).toBe(2)

    await click('Išvalyti žymėjimą')
    expect(loopText()).toBeUndefined()
    expect(outlined()).toBe(0)
  })

  test('outlines the selected neighbours without their shared border', async () => {
    await open()

    await wand(0)

    const borders = Array.from(
      container.querySelectorAll('.map-paint__outline'),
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

  test('compares only the visible values', async () => {
    await open()
    await press(regions()[0]!)

    await wand(1)
    expect(loopText()).toBe('Kilpa aktyvi → 1 regionas (2)')

    await click(container.querySelector('[aria-label="Slėpti Reikšmė 1"]')!)
    await press(regions()[1]!)
    expect(loopText()).toBe('Kilpa aktyvi → 2 regionai (1, 2)')
  })

  test('limits the brush to the selected area', async () => {
    await open()
    await press(regions()[0]!)
    await wand(0)

    await pickTool('Trintukas')
    await press(regions()[1]!)

    expect(Object.keys(current.painted)).toEqual(['reg00001'])
    expect(container.textContent).toContain('Veikia tik kilpos viduje (1 reg.)')
  })

  test('replaces the selection by a region outside of it', async () => {
    await open()
    await wand(0)

    await wand(2)

    expect(loopText()).toBe('Kilpa aktyvi → 1 regionas (3)')
    expect(outlined()).toBe(1)
  })

  test('drops the searched region outside the selected area', async () => {
    await open()
    await type('input[type="search"]', 'preila')
    await act(async () => {
      container
        .querySelector<HTMLFormElement>('form[role="search"]')!
        .requestSubmit()
    })
    await click('3 · Preila')
    expect(outlined()).toBe(1)

    await wand(0)
    await click('Vienas regionas')

    expect(outlined()).toBe(2)
    expect(container.querySelector('.region-search__name')).toBeNull()
  })

  test.each([
    ['without a selection', async () => {}, undefined],
    ['with a selection', () => wand(0), 'Kilpa aktyvi → 2 regionai (1, 2)'],
  ])('ignores a click outside the regions %s', async (_, prepare, expected) => {
    await open()
    await prepare()
    await pickTool('Stebuklinga lazdelė')

    await press(svg())

    expect(loopText()).toBe(expected)
  })
})

describe('MapNew tabs in the address', () => {
  test('writes the open window after the hash', async () => {
    await render()
    expect(window.location.hash).toBe('#adjust')

    await pickBase()
    await openPainting()

    expect(window.location.hash).toBe('#painting')
  })

  test('stays on the first window when there is no base yet', async () => {
    window.history.replaceState(null, '', '#painting')
    await render()

    expect(window.location.hash).toBe('#adjust')
    expect(container.querySelector('.map-paint__workspace')).toBeNull()
  })
})
