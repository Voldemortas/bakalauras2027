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
import {withLayout} from 'src/routes/common/Layout.tsx'
import {setURL} from 'test/setURL.ts'
import {openDirectLink} from 'test/openDirectLink.ts'
import {slideTo} from 'test/slideTo.ts'

const browsed = (map: Partial<BrowsedMap>): BrowsedMap => ({
  id: 'map00001',
  name: '**Dvibalsiai**',
  mapCode: 'LKA-I-014',
  tags: ['Fonetika'],
  legends: ['Vienas', 'Du'],
  baseId: 'base0001',
  baseName: 'Lietuva',
  author: 'Rasa Rasaitė, VU',
  editedAt: Date.UTC(2026, 4, 17, 12),
  isPublished: true,
  isDefault: false,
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
  base: {
    svgUrl: 'https://example.com/a.svg',
    regions: [{id: 'reg00001', code: 'r_1', name: 'Nida'}],
  },
})

const render = async (
  listed = maps,
  props: {
    mapId?: string
    region?: string
    canEdit?: boolean
    defaultBaseId?: string
  } = {}
) => {
  await act(async () =>
    root.render(
      <Landing maps={listed} canEdit={false} defaultBaseId={null} {...props} />
    )
  )
  await act(async () => Bun.sleep(5))
}
const text = (selector: string) =>
  Array.from(container.querySelectorAll(selector), (node) => node.textContent)
const cards = () =>
  Array.from(
    container.querySelectorAll<HTMLButtonElement>('.map-browser__card')
  )
const title = () =>
  container.querySelector('.viewer-header__name-spoken')?.textContent

const change = async (selector: string, value: string) => {
  const field = container.querySelector<HTMLInputElement>(selector)!
  const prototype = Object.getPrototypeOf(field)
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(field, value)
    field.dispatchEvent(new Event('input', {bubbles: true}))
    field.dispatchEvent(new Event('change', {bubbles: true}))
  })
}
const options = () =>
  Array.from(
    container.querySelectorAll<HTMLButtonElement>('.filter-menu__option')
  )
const toggleOf = (name: string) =>
  container.querySelector<HTMLButtonElement>(`.filter-menu--${name} > button`)!
const openMenu = (name: string) => act(async () => toggleOf(name).click())
const chooseBase = async (name: string) => {
  await openMenu('base')
  const option = options().find((candidate) =>
    candidate.textContent!.startsWith(name)
  )!
  await act(async () => option.click())
}
const search = (query: string) => change('input[type="search"]', query)

beforeEach(() => {
  setURL('http://localhost/')
  requested = []
  respond = (url) =>
    Response.json(
      url.includes('map00002') ? record('Antras', 'map00002') : record('Pirmas')
    )
  spyOn(globalThis, 'fetch').mockImplementation((async (url: string) => {
    if (url.endsWith('.svg')) {
      return new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path id="r_1" d="M0 0h9v9z"/></svg>'
      )
    }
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
  setURL('about:blank')
})

describe('Landing', () => {
  test('keeps the photo slider value when switching maps', async () => {
    respond = (url) => {
      const {map, ...rest} = url.includes('map00002')
        ? record('Antras', 'map00002')
        : record('Pirmas')
      return Response.json({
        ...rest,
        map: {...map, photoUrl: 'https://example.com/p.png'},
      })
    }
    const slider = () =>
      container.querySelector<HTMLInputElement>('input[type="range"]')!
    await render()

    await slideTo(slider(), 70)
    await act(async () => cards()[1]!.click())
    await act(async () => Bun.sleep(5))

    expect(title()).toBe('Antras')
    expect(slider().value).toBe('70')
  })

  test('lists the maps with only their code and name', async () => {
    await render()

    expect(cards().map((card) => card.textContent)).toEqual([
      'LKA-I-014Dvibalsiai',
      'Priebalsiai',
    ])
    expect(text('.map-browser__shown')).toEqual(['Rodoma 2 iš 2 žemėlapių'])
  })

  test('shows the first map and then the chosen one', async () => {
    await render()

    expect(requested).toEqual(['/map/map00001/json'])
    expect(title()).toBe('Pirmas')
    expect(cards()[0]!.getAttribute('aria-current')).toBe('true')

    await act(async () => cards()[1]!.click())
    await act(async () => Bun.sleep(5))

    expect(title()).toBe('Antras')
    expect(await openDirectLink(container)).toBe('/map/map00002')
    expect(cards()[1]!.getAttribute('aria-current')).toBe('true')
    expect(container.querySelector('.map-viewer__actions')).toBeNull()
    expect(cards()[0]!.hasAttribute('aria-current')).toBe(false)
  })

  test('filters the list by the query, keeping the shown map', async () => {
    await render()

    await search('kietas')

    expect(text('.map-browser__name')).toEqual(['Priebalsiai'])
    expect(text('.map-browser__shown')).toEqual(['Rodoma 1 iš 2 žemėlapių'])
    expect(title()).toBe('Pirmas')

    await search('nėra tokio')

    expect(cards()).toHaveLength(0)
    expect(container.textContent).toContain('Nieko nerasta.')
  })

  const twoBases = [
    browsed({}),
    browsed({id: 'map00003', name: 'Antras'}),
    browsed({
      id: 'map00002',
      name: 'Priebalsiai',
      baseId: 'base0002',
      baseName: 'Aukštaitija',
    }),
  ]

  test('always lists one base, starting with that of the shown map', async () => {
    await render(twoBases, {mapId: 'map00002'})
    expect(toggleOf('base').textContent).toBe('Aukštaitija (1)')
    expect(toggleOf('base').getAttribute('aria-label')).toBe(
      'Pagrindas: Aukštaitija (1)'
    )
    expect(toggleOf('tags').hasAttribute('aria-label')).toBe(false)
    expect(text('.map-browser__name')).toEqual(['Priebalsiai'])

    await openMenu('base')
    expect(options().map((option) => option.textContent)).toEqual([
      'Aukštaitija1',
      'Lietuva2',
    ])
    expect(options()[0]!.getAttribute('aria-pressed')).toBe('true')

    await act(async () => options()[1]!.click())

    expect(options()).toHaveLength(0)
    expect(toggleOf('base').textContent).toBe('Lietuva (2)')
    expect(text('.map-browser__name')).toEqual(['Dvibalsiai', 'Antras'])
    expect(text('.map-browser__shown')).toEqual(['Rodoma 2 iš 2 žemėlapių'])
  })

  const tagged = [
    browsed({tags: ['fonetika', 'galūnės']}),
    browsed({id: 'map00002', name: 'Antras', tags: ['Fonetika']}),
    browsed({id: 'map00004', name: 'Ketvirtas', tags: ['leksika']}),
    browsed({
      id: 'map00003',
      name: 'Trečias',
      tags: ['morfologija'],
      baseId: 'base0002',
      baseName: 'Aukštaitija',
    }),
  ]
  const boxes = () =>
    Array.from(
      container.querySelectorAll<HTMLInputElement>('.filter-menu__checkbox')
    )
  const tagRows = () => text('.filter-menu__check')
  const check = (index: number) => act(async () => boxes()[index]!.click())

  test('filters the list by any checked tag until cleared', async () => {
    await render(tagged)
    expect(toggleOf('tags').textContent).toBe('Žymos')

    await openMenu('tags')
    expect(text('.filter-menu__title')).toEqual(['Filtruoti pagal žymas (3)'])
    expect(tagRows()).toEqual(['fonetika2', 'galūnės1', 'leksika1'])

    await check(1)
    expect(text('.map-browser__name')).toEqual(['Dvibalsiai'])
    await check(2)

    expect(text('.map-browser__name')).toEqual(['Dvibalsiai', 'Ketvirtas'])
    expect(toggleOf('tags').textContent).toBe('Žymos (2)')

    await act(async () =>
      container.querySelector<HTMLButtonElement>('.filter-menu__clear')!.click()
    )

    expect(cards()).toHaveLength(3)
    expect(toggleOf('tags').textContent).toBe('Žymos')
  })

  test('offers the tags of the chosen base and those still checked', async () => {
    await render(tagged)
    await openMenu('tags')
    await check(2)

    await chooseBase('Aukštaitija')

    expect(tagRows()).toEqual(['leksika0', 'morfologija1'])
    expect(boxes()[0]!.checked).toBe(true)

    await check(0)

    expect(tagRows()).toEqual(['morfologija1'])
  })

  test('closes a menu on Escape and on a press outside it', async () => {
    await render()
    const press = (target: EventTarget, event: Event) =>
      act(async () => {
        target.dispatchEvent(event)
      })

    await openMenu('base')
    await press(options()[0]!, new Event('pointerdown', {bubbles: true}))
    expect(toggleOf('base').getAttribute('aria-expanded')).toBe('true')

    await press(document, new KeyboardEvent('keydown', {key: 'Escape'}))
    expect(options()).toHaveLength(0)
    expect(document.activeElement).toBe(toggleOf('base'))

    await openMenu('base')
    await press(document.body, new Event('pointerdown', {bubbles: true}))
    expect(options()).toHaveLength(0)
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

  test('shows the author and date of the shown map', async () => {
    await render()

    expect(text('.map-viewer__fact')).toEqual([
      'Rasa Rasaitė, VU',
      '2026-05-17',
    ])
  })

  test('offers the actions of the shown map to editors', async () => {
    await render(maps, {canEdit: true})
    await act(async () =>
      container
        .querySelector<HTMLButtonElement>('[aria-label="Veiksmai"]')!
        .click()
    )

    expect(
      container.querySelector('.map-viewer__actions a[href$="/edit"]')
    ).not.toBeNull()
  })

  test('puts the chosen map in the address and the title', async () => {
    await render()
    expect(window.location.pathname).toBe('/')
    const {length} = window.history

    await act(async () => cards()[1]!.click())

    expect(window.location.pathname).toBe('/map/map00002')
    expect(window.history.length).toBe(length)
    expect(document.title).toBe('Priebalsiai – Kalbinių žemėlapių sistema')
  })

  test('opens the map of a direct link', async () => {
    await render(maps, {mapId: 'map00002'})

    expect(requested).toEqual(['/map/map00002/json'])
    expect(cards()[1]!.getAttribute('aria-current')).toBe('true')
    expect(container.querySelector('.map-browser--linked')).not.toBeNull()
  })

  test('is not linked without a direct link, even after a pick', async () => {
    await render()
    await act(async () => cards()[1]!.click())

    expect(container.querySelector('.map-browser--linked')).toBeNull()
  })

  test('updates the path of the page footer', async () => {
    const Page = withLayout(Landing)
    await act(async () =>
      root.render(<Page maps={maps} canEdit={false} defaultBaseId={null} />)
    )

    await act(async () => cards()[1]!.click())

    expect(
      container.querySelector('.site-footer__text--mono')?.textContent
    ).toBe('/map/map00002')
  })

  const defaulted = [
    browsed({}),
    browsed({
      id: 'map00003',
      isPublished: false,
      baseId: 'base0002',
      baseName: 'Aukštaitija',
    }),
    browsed({id: 'map00004', baseId: 'base0002', baseName: 'Aukštaitija'}),
    browsed({
      id: 'map00002',
      baseId: 'base0002',
      baseName: 'Aukštaitija',
      isDefault: true,
    }),
  ]

  test('opens the default map of the default base at /', async () => {
    await render(defaulted, {defaultBaseId: 'base0002'})

    expect(requested).toEqual(['/map/map00002/json'])
    expect(window.location.pathname).toBe('/')
  })

  test('opens the first published map of a default base without a default map', async () => {
    await render(
      defaulted.map((map) => ({...map, isDefault: false})),
      {defaultBaseId: 'base0002'}
    )

    expect(requested).toEqual(['/map/map00004/json'])
  })

  test('opens a linked map despite the defaults', async () => {
    await render(defaulted, {mapId: 'map00001', defaultBaseId: 'base0002'})

    expect(requested).toEqual(['/map/map00001/json'])
  })

  test('opens the default map of a chosen base', async () => {
    await render(defaulted)

    await chooseBase('Aukštaitija')

    expect(window.location.pathname).toBe('/map/map00002')
  })

  test('keeps the current map for a base without published maps', async () => {
    await render([
      browsed({}),
      browsed({
        id: 'map00003',
        isPublished: false,
        baseId: 'base0002',
        baseName: 'Aukštaitija',
      }),
    ])

    await chooseBase('Aukštaitija')

    expect(window.location.pathname).toBe('/')
    expect(requested).toEqual(['/map/map00001/json'])
  })

  test('badges the default maps', async () => {
    await render(defaulted, {defaultBaseId: 'base0002'})

    expect(
      cards().map((card) =>
        Boolean(card.querySelector('.map-browser__default'))
      )
    ).toEqual([false, false, true])
    expect(text('.map-browser__default')).toEqual(['Numatytasis'])
  })

  const clickRegion = () =>
    act(async () => {
      container
        .querySelector('.map-paint__region')!
        .dispatchEvent(new MouseEvent('click', {bubbles: true}))
    })

  test('keeps the selected region in the address and the direct link', async () => {
    await render()

    await clickRegion()
    expect(window.location.pathname).toBe('/map/map00001/reg00001')
    expect(await openDirectLink(container)).toBe('/map/map00001/reg00001')
    expect(
      container
        .querySelector('.share-buttons a[href$="/svg"]')
        ?.getAttribute('href')
    ).toBe('/map/map00001/svg')

    await clickRegion()
    expect(window.location.pathname).toBe('/')
    expect(await openDirectLink(container)).toBe('/map/map00001')
  })

  test('opens the region of a direct link', async () => {
    await render(maps, {mapId: 'map00001', region: 'reg00001'})

    expect(
      container.querySelector('.map-viewer__point-name')?.textContent
    ).toBe('Nida')
    expect(window.location.pathname).toBe('/map/map00001/reg00001')
  })

  test('drops the region when another map is picked', async () => {
    await render(maps, {mapId: 'map00001', region: 'reg00001'})

    await act(async () => cards()[1]!.click())

    expect(window.location.pathname).toBe('/map/map00002')
  })
})
