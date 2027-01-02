import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {MAX_GROUP_MAPS} from 'src/routes/group/groupCombos.ts'
import Groups from 'src/routes/group/Groups.tsx'
import type {BrowsedMap} from 'src/routes/landing/getLandingParams.ts'
import {setURL} from 'test/setURL.ts'
import {record, SVG, withPhotos} from './record.ts'
import {openDirectLink} from 'test/openDirectLink.ts'
import {slideTo} from 'test/slideTo.ts'

const browsed = (map: Partial<BrowsedMap>): BrowsedMap => ({
  id: 'map00001',
  name: 'Balsiai',
  mapCode: '',
  tags: [],
  legends: ['Vienas'],
  baseId: 'base0001',
  baseName: 'Lietuva',
  author: null,
  editedAt: 0,
  isPublished: true,
  isDefault: false,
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
let served: typeof record

beforeEach(async () => {
  setURL('http://localhost/group')
  requested = []
  served = record
  spyOn(globalThis, 'fetch').mockImplementation((async (url: string) => {
    if (url.endsWith('.svg')) return new Response(SVG)
    requested.push(url)
    return Response.json(served)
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
  setURL('about:blank')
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
const baseButton = () =>
  container.querySelector<HTMLButtonElement>('.filter-menu--base > button')!

test('starts with nothing selected and the maps of one base', () => {
  expect(names()).toEqual(['Balsiai', 'Priebalsiai'])
  expect(baseButton().textContent).toBe('Lietuva (2)')
  expect(container.textContent).toContain('Pasirink bent vieną žemėlapį.')
  expect(requested).toEqual([])
})

test('starts with the default base', async () => {
  await act(async () => root.unmount())
  root = createRoot(container)
  await act(async () =>
    root.render(<Groups maps={maps} defaultBaseId="base0002" />)
  )

  expect(names()).toEqual(['Latviai'])
})

test('has no default badges', async () => {
  await act(async () =>
    root.render(<Groups maps={[browsed({isDefault: true})]} />)
  )

  expect(container.querySelector('.map-browser__card')).not.toBeNull()
  expect(container.querySelector('.map-browser__default')).toBeNull()
})

test('hides maps of other bases and loads the selected group', async () => {
  await click(1)

  expect(names()).toEqual(['Balsiai', 'Priebalsiai'])
  expect(baseButton().textContent).toBe('Lietuva (2)')
  expect(baseButton().disabled).toBe(true)

  await click(0)

  expect(requested).toEqual([
    '/overlay/map00002/json',
    '/overlay/map00002,map00001/json',
  ])
  expect(container.querySelector('.map-viewer__card')).not.toBeNull()

  await click(0)
  await click(1)

  expect(names()).toEqual(['Balsiai', 'Priebalsiai'])
  expect(baseButton().disabled).toBe(false)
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

type Linked = Omit<Parameters<typeof Groups>[0], 'maps'>

const open = async (address: string, props: Linked = {}) => {
  await act(async () => root.unmount())
  setURL(`http://localhost${address}`)
  root = createRoot(container)
  await act(async () => root.render(<Groups maps={maps} {...props} />))
  await act(async () => Bun.sleep(5))
}
const address = () => window.location.pathname + window.location.hash
const pressed = () =>
  Array.from(
    container.querySelectorAll('.map-browser__card[aria-pressed="true"]'),
    (card) => card.querySelector('.map-browser__name')!.textContent
  )

test('keeps the selected maps in the path and the title', async () => {
  const {length} = window.history

  await click(1)
  await click(0)
  expect(address()).toBe('/overlay/map00002,map00001')
  expect(document.title).toBe(
    'Priebalsiai + Balsiai – Kalbinių žemėlapių sistema'
  )

  await click(0)
  await click(1)
  expect(address()).toBe('/group#combos')
  expect(document.title).toBe('Persidengimai – Kalbinių žemėlapių sistema')
  expect(window.history.length).toBe(length)
})

test('tells the view and the point apart by the path', async () => {
  await click(0)
  await mode('Panašumas')
  expect(address()).toBe('/similarity/map00001')

  await pickRegion(1)
  expect(address()).toBe('/similarity/map00001/reg00002')

  await mode('Deriniai')
  expect(address()).toBe('/overlay/map00001/reg00002')
  expect(await openDirectLink(container)).toBe('/overlay/map00001/reg00002')
  expect(
    container
      .querySelector('.share-buttons a[href$="/svg"]')
      ?.getAttribute('href')
  ).toBe('/overlay/map00001/svg')

  await pickRegion(1)
  expect(address()).toBe('/overlay/map00001')
})

test('opens the maps of a direct link', async () => {
  await open('/overlay/map00002,map00001', {
    selectedIds: ['map00002', 'map00001'],
    mode: 'combos',
  })

  expect(pressed()).toEqual(['Balsiai', 'Priebalsiai'])
  expect(baseButton().textContent).toBe('Lietuva (2)')
  expect(requested).toEqual(['/overlay/map00002,map00001/json'])
  expect(address()).toBe('/overlay/map00002,map00001')
  expect(container.querySelector('.map-browser--linked')).not.toBeNull()
})

test('opens the point of a direct link', async () => {
  await open('/similarity/map00001/reg00002', {
    selectedIds: ['map00001'],
    mode: 'similarity',
    region: 'reg00002',
  })

  expect(requested).toEqual(['/similarity/map00001/json'])
  expect(pointName()).toBe('Juodkrantė')
  expect(address()).toBe('/similarity/map00001/reg00002')
})

test('cleans a link having no usable maps', async () => {
  await open('/overlay/unknown1', {selectedIds: [], mode: 'combos'})

  expect(requested).toEqual([])
  expect(address()).toBe('/group#combos')
})

test('keeps the photo slider value when changing maps and views', async () => {
  const url = 'https://example.com/p.png'
  served = {...record, maps: withPhotos(url, url)}
  const slider = () =>
    container.querySelector<HTMLInputElement>('input[type="range"]')!
  await click(0)
  await slideTo(slider(), 60)

  await click(1)
  expect(slider().value).toBe('60')

  await mode('Panašumas')
  expect(slider().value).toBe('60')
})

test('removes maps from the header, one or all at once', async () => {
  await click(0)
  await click(1)
  const press = async (selector: string) => {
    await act(async () =>
      container.querySelector<HTMLButtonElement>(selector)!.click()
    )
    await act(async () => Bun.sleep(5))
  }

  await press('.viewer-header__remove')
  expect(requested.at(-1)).toBe('/overlay/map00002/json')

  await press('.viewer-header__clear')
  expect(container.textContent).toContain('Pasirink bent vieną žemėlapį.')
  expect(container.querySelector('.viewer-header__map')).toBeNull()
})

const shared = () =>
  Array.from(container.querySelectorAll('.share-buttons a'), (link) =>
    link.getAttribute('href')
  )
const find = (selector: string) =>
  container.querySelector<HTMLButtonElement>(selector)!
const pressFocused = async (button: HTMLButtonElement) => {
  button.focus()
  await act(async () => button.click())
  await act(async () => Bun.sleep(5))
}

test('shares the combined maps', async () => {
  await click(1)
  await click(0)

  expect(await openDirectLink(container)).toBe('/overlay/map00002,map00001')
  expect(shared()).toEqual([
    '/overlay/map00002,map00001/svg',
    '/overlay/map00002,map00001/json',
  ])
})

test('shares the picked point, or only the data without one', async () => {
  await click(0)
  await click(1)
  await mode('Panašumas')
  expect(shared()).toEqual(['/similarity/map00001,map00002/json'])

  await pickRegion(1)

  expect(await openDirectLink(container)).toBe(
    '/similarity/map00001,map00002/reg00002'
  )
  expect(shared()).toEqual([
    '/similarity/map00001,map00002/reg00002/svg',
    '/similarity/map00001,map00002/reg00002/json',
  ])
})

test('keeps the focus on the mode while the other view loads', async () => {
  await click(0)
  const similarity = Array.from(
    container.querySelectorAll<HTMLButtonElement>('.map-viewer__mode')
  ).at(-1)!

  await pressFocused(similarity)

  expect(document.activeElement).toBe(similarity)
})

test('moves the focus to the next chip when one is removed', async () => {
  await click(0)
  await click(1)

  await pressFocused(find('[aria-label="Pašalinti Balsiai"]'))

  expect(document.activeElement).toBe(
    find('[aria-label="Pašalinti Priebalsiai"]')
  )
})
