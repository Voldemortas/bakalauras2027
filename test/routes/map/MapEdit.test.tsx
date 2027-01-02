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
import MapEdit from 'src/routes/map/MapEdit.tsx'
import type {MapBase, MapRecord} from 'src/routes/map/mapDraft.ts'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path id="r_1" d="M0 0h10v10z"/><path id="r_2" d="M50 50h10v10z"/>
</svg>`

const base: MapBase = {
  id: 'base0001',
  name: 'Lietuva',
  svgUrl: 'https://example.com/a.svg',
  points: [{label: 'A', x: 0, y: 0}],
  regions: [
    {id: 'reg00001', code: '1', name: 'Nida'},
    {id: 'reg00002', code: '2', name: 'Juodkrantė'},
  ],
  legendArea: null,
  specialCharacters: '',
}

const saved: MapRecord['map'] = {
  name: 'Tarmės',
  baseId: base.id,
  photoUrl: 'https://example.com/p.png',
  isPublished: false,
  showNoData: false,
  mapCode: 'K-1',
  source: 'Atlasas',
  tags: ['tarmės', 'žemaičiai'],
  transform: {xOffset: 1, yOffset: 2, scaleX: 1, scaleY: 1, rotation: 3},
  alignmentPoints: [{label: 'A', base: {x: 0, y: 0}, overlay: {x: 7, y: 8}}],
  legendArea: null,
  legends: [
    {id: 'leg00001', label: 'Vienas', color: '#ff0000', regions: ['reg00001']},
    {
      id: 'leg00002',
      label: 'Du',
      color: '#00ff00',
      regions: ['reg00002', 'reg00001'],
    },
  ],
}

let container: HTMLDivElement
let root: Root
let requests: {url: string; method: string; body: unknown}[]
let saveResponse: () => Response

const settle = () => act(async () => Bun.sleep(5))

beforeEach(async () => {
  requests = []
  saveResponse = () => new Response(null, {status: 204})
  spyOn(globalThis, 'fetch').mockImplementation((async (
    url: string,
    init?: RequestInit
  ) => {
    if (!init?.method) {
      return url.endsWith('missing.svg')
        ? new Response('', {status: 404})
        : new Response(SVG)
    }
    requests.push({
      url,
      method: init.method,
      body: JSON.parse(init.body as string),
    })
    return saveResponse()
  }) as unknown as typeof fetch)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () =>
    root.render(
      <MapEdit
        id="map00001"
        map={saved}
        base={base}
        tagHints={['dzūkai', 'tarmės']}
      />
    )
  )
  await settle()
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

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

const input = (selector: string) =>
  container.querySelector(selector) as HTMLInputElement

const leaves = () => {
  const event = new Event('beforeunload', {cancelable: true})
  window.dispatchEvent(event)
  return !event.defaultPrevented
}

describe('MapEdit', () => {
  test('opens the saved map with its base locked', () => {
    expect(container.querySelector('h1')?.textContent).toBe(
      'Redaguojama: Tarmės'
    )
    const select = container.querySelector('select')!
    expect(select.value).toBe(base.id)
    expect(select.disabled).toBe(true)
    expect(input('input[type="url"]').value).toBe(saved.photoUrl)
    expect(input('input[name="rotation"]').value).toBe('3')
    expect(button('Pirmyn').disabled).toBe(false)
    expect(leaves()).toBe(true)
  })

  test('shows the new name in the title only once it is saved', async () => {
    const title = () => container.querySelector('h1')?.textContent
    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', 'Naujas')
    expect(title()).toBe('Redaguojama: Tarmės')

    await click('Išsaugojimas')
    await click('Išsaugoti')

    expect(title()).toBe('Redaguojama: Naujas')
    expect(document.title).toBe('Naujas – Kalbinių žemėlapių sistema')
  })

  test('leaves formatting marks out of the tab title after saving', async () => {
    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', '//Naujas//')
    await click('Išsaugojimas')
    await click('Išsaugoti')

    expect(document.title).toBe('Naujas – Kalbinių žemėlapių sistema')
  })

  test('turns the regions without data on and saves it', async () => {
    await click('Pavadinimas ir legenda')
    expect(input('input[name="showNoData"]').checked).toBe(false)

    await click(input('input[name="showNoData"]'))

    expect(leaves()).toBe(false)
    await click('Išsaugojimas')
    await click('Išsaugoti')
    expect(requests[0]?.body).toMatchObject({showNoData: true})
    expect(leaves()).toBe(true)
  })

  test('does not move a saved point by a stray click', async () => {
    const svg = container.querySelector('.map-canvas__svg') as SVGSVGElement
    svg.getBoundingClientRect = () =>
      ({left: 0, top: 0, width: 100, height: 100}) as DOMRect

    await click(svg, {clientX: 40, clientY: 40})

    expect(container.querySelector('circle')?.getAttribute('cx')).toBe('7')
    expect(leaves()).toBe(true)
  })

  test('restores the last saved alignment, not the base points', async () => {
    const marker = () => container.querySelector('circle')!
    const expectAlignment = (x: string, y: string, rotation: string) => {
      expect(marker().getAttribute('cx')).toBe(x)
      expect(marker().getAttribute('cy')).toBe(y)
      expect(input('input[name="rotation"]').value).toBe(rotation)
    }

    const svg = container.querySelector('.map-canvas__svg') as SVGSVGElement
    svg.getBoundingClientRect = () =>
      ({left: 0, top: 0, width: 100, height: 100}) as DOMRect
    await click(container.querySelector('.map-adjust__point-name')!)
    await click(svg, {clientX: 40, clientY: 50})
    expect(marker().getAttribute('cx')).toBe('40')
    await type('input[name="rotation"]', '10')
    await click('Atstatyti taškus')

    expectAlignment('7', '8', '3')
    expect(leaves()).toBe(true)

    await type('input[name="rotation"]', '10')
    await click('Išsaugojimas')
    await click('Išsaugoti')
    await click('Įkėlimas ir derinimas')
    await type('input[name="rotation"]', '20')
    await click('Atstatyti taškus')

    expectAlignment('7', '8', '10')
  })

  test('restores the saved legends and painting', async () => {
    await click('Pavadinimas ir legenda')
    expect(
      Array.from(
        container.querySelectorAll<HTMLInputElement>(
          '.map-legend__value-input'
        ),
        (element) => element.value
      )
    ).toEqual(['Vienas', 'Du'])

    await click('Peržiūra')
    expect(container.textContent).toContain('2 / 2')
  })

  test('undoes painting back to the saved map', async () => {
    const history = (name: 'Atšaukti' | 'Pakartoti') =>
      container.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!
    await click('Dažymas')
    expect(history('Atšaukti').disabled).toBe(true)
    expect(history('Pakartoti').disabled).toBe(true)

    spyOn(window, 'confirm').mockReturnValue(true)
    await click('Nužymėti visus')
    expect(leaves()).toBe(false)

    await click(history('Atšaukti'))
    expect(leaves()).toBe(true)
    expect(history('Atšaukti').disabled).toBe(true)
  })

  test('warns before leaving only while there are unsaved changes', async () => {
    await click('Dažymas')
    const region = () => container.querySelector('path[data-region]')!
    const press = () =>
      act(async () => {
        region().dispatchEvent(
          new PointerEvent('pointerdown', {bubbles: true, button: 0})
        )
      })
    const tool = (name: string) =>
      click(container.querySelector(`[aria-label="${name}"]`)!)

    await tool('Trintukas')
    await press()
    expect(leaves()).toBe(false)

    await tool('Teptukas')
    await press()
    expect(leaves()).toBe(true)
  })

  test('saves the changes and stays on the page', async () => {
    const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', 'Naujas')
    expect(leaves()).toBe(false)
    await click('Išsaugojimas')

    await click('Išsaugoti')

    expect(requests).toEqual([
      {
        url: '/map/map00001',
        method: 'PUT',
        body: {
          ...saved,
          name: 'Naujas',
          legends: [
            {label: 'Vienas', color: '#ff0000', regions: ['reg00001']},
            {
              label: 'Du',
              color: '#00ff00',
              regions: ['reg00001', 'reg00002'],
            },
          ],
        },
      },
    ])
    expect(container.querySelector('[role="status"]')?.textContent).toBe(
      'Išsaugota.'
    )
    expect(button('Išsaugoti').disabled).toBe(false)
    expect(leaves()).toBe(true)
    expect(assign).not.toHaveBeenCalled()

    await click('Atgal')
    await click('Išsaugojimas')
    expect(container.querySelector('[role="status"]')).not.toBeNull()

    await click(container.querySelector('.map-checkbox')!)
    expect(container.querySelector('[role="status"]')?.textContent).toBe(
      'Neišsaugoti pakeitimai.'
    )
    expect(leaves()).toBe(false)
  })

  const tags = () =>
    Array.from(
      container.querySelectorAll('.map-details__name'),
      (tag) => tag.textContent
    )

  const pressEnter = () =>
    act(async () => {
      input('input[name="tag"]').dispatchEvent(
        new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})
      )
    })

  test('edits the code, source and tags and saves them', async () => {
    await click('Išsaugojimas')
    expect(input('input[name="mapCode"]').value).toBe('K-1')
    expect(input('textarea[name="source"]').value).toBe('Atlasas')
    expect(tags()).toEqual(['tarmės', 'žemaičiai'])

    await type('input[name="mapCode"]', 'K-2')
    await type('textarea[name="source"]', 'Archyvas')
    await click(
      container.querySelector('[aria-label="Pašalinti žymą tarmės"]')!
    )
    await type('input[name="tag"]', ' aukštaičiai ')
    await click('Pridėti žymą')
    expect(input('input[name="tag"]').value).toBe('')
    await type('input[name="tag"]', 'dzūkai')
    await pressEnter()

    expect(tags()).toEqual(['žemaičiai', 'aukštaičiai', 'dzūkai'])
    expect(leaves()).toBe(false)
    await click('Išsaugoti')

    expect(requests[0]?.body).toMatchObject({
      mapCode: 'K-2',
      source: 'Archyvas',
      tags: ['žemaičiai', 'aukštaičiai', 'dzūkai'],
    })
    expect(leaves()).toBe(true)
  })

  test('keeps a comma as part of the tag', async () => {
    await click('Išsaugojimas')
    expect(input('input[name="tag"]').closest('label')?.textContent).toBe(
      'Žymos'
    )

    await type('input[name="tag"]', ' Kaunas, apylinkės ')
    await pressEnter()

    expect(tags()).toEqual([...saved.tags, 'Kaunas, apylinkės'])
  })

  test('hints the existing tags that the map does not have yet', async () => {
    const hints = () => {
      const list = input('input[name="tag"]').getAttribute('list')!
      return Array.from(
        document.getElementById(list)!.querySelectorAll('option'),
        (option) => option.value
      )
    }
    await click('Išsaugojimas')
    expect(hints()).toEqual(['dzūkai'])

    await click(
      container.querySelector('[aria-label="Pašalinti žymą tarmės"]')!
    )
    expect(hints()).toEqual(['dzūkai', 'tarmės'])
  })

  test('keeps several sources on separate lines', async () => {
    await click('Išsaugojimas')
    const field = input('textarea[name="source"]')
    expect(field.closest('label')?.textContent).toStartWith('Šaltiniai')

    await type('textarea[name="source"]', 'Atlasas\nArchyvas')
    await click('Išsaugoti')

    expect(requests[0]?.body).toMatchObject({source: 'Atlasas\nArchyvas'})
  })

  test('does not add blank or repeated tags', async () => {
    await click('Išsaugojimas')

    for (const value of ['   ', ' tarmės ']) {
      await type('input[name="tag"]', value)
      await pressEnter()
    }

    expect(tags()).toEqual(saved.tags)
    expect(input('input[name="tag"]').value).toBe('')
    expect(leaves()).toBe(true)
  })

  test('ignores case when comparing tags and hints', async () => {
    await click('Išsaugojimas')

    await type('input[name="tag"]', 'ŽEMAIČIAI')
    await pressEnter()
    expect(tags()).toEqual(saved.tags)

    await type('input[name="tag"]', 'Dzūkai')
    await pressEnter()
    expect(tags()).toEqual([...saved.tags, 'Dzūkai'])
    expect(container.querySelectorAll('datalist option')).toHaveLength(0)
  })

  test('keeps room for the tags before there are any', async () => {
    await click('Išsaugojimas')
    for (const tag of saved.tags ?? []) {
      await click(
        container.querySelector(`[aria-label="Pašalinti žymą ${tag}"]`)!
      )
    }

    expect(container.querySelector('.map-details__tags')).not.toBeNull()
  })

  const status = () => container.querySelector('.save-bar__status')?.textContent

  test.each([
    'Įkėlimas ir derinimas',
    'Pavadinimas ir legenda',
    'Dažymas',
    'Peržiūra',
  ])('saves from %s and stays there', async (label) => {
    await click(label)
    const current = () =>
      container.querySelector('[aria-current="step"]')?.textContent
    const opened = current()

    await click('Išsaugoti')

    expect(requests).toHaveLength(1)
    expect(current()).toBe(opened)
    expect(status()).toBe('Išsaugota.')
  })

  test('tells about unsaved changes on any window', async () => {
    expect(status()).toBeUndefined()

    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', 'Naujas')

    expect(status()).toBe('Neišsaugoti pakeitimai.')
  })

  test('says what is missing and cannot be saved', async () => {
    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', ' ')

    expect(button('Išsaugoti').disabled).toBe(true)
    expect(container.querySelector('.save-bar__problems')?.textContent).toBe(
      'Įrašyk pavadinimą.'
    )
  })

  test('keeps the failure when another window is opened', async () => {
    saveResponse = () => Response.json({errors: ['Blogai.']}, {status: 400})
    await click('Išsaugoti')

    await click('Peržiūra')

    expect(status()).toBe('Nepavyko išsaugoti. Blogai.')
  })

  test('locks the window while saving', async () => {
    saveResponse = () => new Promise(() => {}) as unknown as Response
    const locked = () =>
      container.querySelector('.map__window')!.hasAttribute('inert')
    expect(locked()).toBe(false)

    await click('Išsaugoti')

    expect(locked()).toBe(true)
  })

  test('adds a typed tag when the field loses focus', async () => {
    await click('Išsaugojimas')
    await act(async () => input('input[name="tag"]').focus())
    await type('input[name="tag"]', 'dzūkai')

    await act(async () => input('input[name="tag"]').blur())
    await click('Išsaugoti')

    expect(requests[0]?.body).toMatchObject({
      tags: [...saved.tags, 'dzūkai'],
    })
  })

  test('can still rename and unpublish when the base svg is broken', async () => {
    const broken = {...base, svgUrl: 'https://example.com/missing.svg'}
    await act(async () =>
      root.render(
        <MapEdit
          key="broken"
          id="map00001"
          map={saved}
          base={broken}
          tagHints={[]}
        />
      )
    )
    await settle()

    expect(container.textContent).toContain('Nepavyko įkelti SVG.')
    expect(button('Dažymas').disabled).toBe(true)
    expect(button('Peržiūra').disabled).toBe(true)
    await click('Pavadinimas ir legenda')
    await type('.map-legend__name', 'Naujas')
    await click('Išsaugojimas')
    await click(container.querySelector('.map-checkbox')!)
    await click('Išsaugoti')

    expect(requests[0]?.body).toMatchObject({
      name: 'Naujas',
      isPublished: true,
      alignmentPoints: saved.alignmentPoints,
    })
    expect(container.querySelector('[role="status"]')).not.toBeNull()
  })

  test('says the map may be gone when saving finds nothing', async () => {
    saveResponse = () => new Response(null, {status: 404})
    await click('Išsaugojimas')

    await click('Išsaugoti')

    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Nepavyko išsaugoti. Baigėsi prisijungimo sesija arba žemėlapis nebeegzistuoja. Prisijunk kitoje kortelėje ir bandyk dar kartą.'
    )
  })

  test('keeps the changes when saving fails', async () => {
    saveResponse = () => Response.json({errors: ['Blogai.']}, {status: 400})
    await click('Išsaugojimas')

    await click('Išsaugoti')

    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Nepavyko išsaugoti. Blogai.'
    )
    expect(container.querySelector('[role="status"]')).toBeNull()
  })
})

describe('MapEdit tabs in the address', () => {
  const visit = async (hash: string) =>
    act(async () => {
      window.history.replaceState(null, '', hash)
      window.dispatchEvent(new Event('hashchange'))
    })
  const step = () =>
    container.querySelector('[aria-current="step"]')?.textContent
  const broken = {...base, svgUrl: 'https://example.com/missing.svg'}

  const reopen = async (hash: string, shownBase = base) => {
    await act(async () => root.unmount())
    window.history.replaceState(null, '', hash)
    root = createRoot(container)
    await act(async () =>
      root.render(
        <MapEdit id="map00001" map={saved} base={shownBase} tagHints={[]} />
      )
    )
    await settle()
  }

  test('opens the window of the address once the SVG arrives', async () => {
    await reopen('#painting')

    expect(window.location.hash).toBe('#painting')
    expect(container.querySelector('.map-paint__workspace')).not.toBeNull()
  })

  test.each(['#painting', '#preview'])(
    'leaves %s of the address when the SVG fails',
    async (hash) => {
      await reopen(hash, broken)

      expect(window.location.hash).toBe('#adjust')
      expect(container.textContent).toContain('Nepavyko įkelti SVG.')
      expect(container.textContent).not.toContain('Įkeliama…')
    }
  )

  test('rejects a window which needs the failed SVG', async () => {
    await reopen('#legend', broken)

    await visit('#painting')

    expect(window.location.hash).toBe('#legend')
    expect(step()).toBe('2. Pavadinimas ir legenda')
  })

  test('keeps the window while saving', async () => {
    saveResponse = () => new Promise(() => {}) as unknown as Response
    await click('Išsaugojimas')
    await click('Išsaugoti')

    await visit('#painting')

    expect(window.location.hash).toBe('#save')
    expect(step()).toBe('5. Išsaugojimas')
  })
})
