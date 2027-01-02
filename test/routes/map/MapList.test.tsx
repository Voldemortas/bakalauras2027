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
import type {MapListItem} from 'src/routes/map/getMapListParams.ts'
import MapList from 'src/routes/map/MapList.tsx'

const maps: MapListItem[] = [
  {
    id: 'map00001',
    name: 'Tarmės',
    baseId: 'base0001',
    baseName: 'Lietuva',
    isDefault: false,
    createdBy: 'admin',
    editedAt: new Date(2026, 0, 5, 12).getTime(),
    isPublished: true,
  },
  {
    id: 'map00002',
    name: 'Žodžiai',
    baseId: 'base0002',
    baseName: 'Latvija',
    isDefault: false,
    createdBy: null,
    editedAt: new Date(2026, 11, 28, 12).getTime(),
    isPublished: false,
  },
]

let container: HTMLDivElement
let root: Root
let requests: {url: string; method?: string}[]
let confirm: ReturnType<typeof spyOn<Window & typeof globalThis, 'confirm'>>

const render = (listed: MapListItem[], canSetDefault = false) =>
  act(async () =>
    root.render(<MapList maps={listed} canSetDefault={canSetDefault} />)
  )
const rows = () => Array.from(container.querySelectorAll('tbody tr'))
const cells = (row: Element) =>
  Array.from(row.querySelectorAll('th, td'), (cell) => cell.textContent)
const hrefs = (element: Element) =>
  Array.from(element.querySelectorAll('a'), (a) => a.getAttribute('href'))
const remove = () =>
  act(async () => rows()[0]!.querySelector('button')!.click())

beforeEach(() => {
  requests = []
  confirm = spyOn(window, 'confirm').mockReturnValue(true)
  spyOn(globalThis, 'fetch').mockImplementation((async (
    url: string,
    init?: RequestInit
  ) => {
    requests.push({url, method: init?.method})
    return new Response(null, {status: 204})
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

describe('MapList', () => {
  test('shows every map with its base, author, edit date and publication', async () => {
    await render(maps)

    expect(rows().map((row) => cells(row).slice(0, 5))).toEqual([
      ['Tarmės', 'Lietuva', 'admin', '2026-01-05', 'Taip'],
      ['Žodžiai', 'Latvija', '—', '2026-12-28', 'Ne'],
    ])
  })

  test('links to the preview, edit and copy pages of each map', async () => {
    await render(maps)

    expect(rows().map(hrefs)).toEqual([
      ['/map/map00001', '/map/map00001/edit', '/map/map00001/copy'],
      ['/map/map00002', '/map/map00002/edit', '/map/map00002/copy'],
    ])
  })

  test('has a button to create a new map', async () => {
    for (const listed of [maps, []]) {
      await render(listed)

      expect(hrefs(container)).toContain('/map/new')
    }
  })

  test('says when there are no maps', async () => {
    await render([])

    expect(container.textContent).toContain('Žemėlapių dar nėra.')
    expect(container.querySelector('table')).toBeNull()
  })

  test('deletes a map once confirmed and removes it from the list', async () => {
    await render(maps)

    await remove()

    expect(confirm.mock.calls[0]![0]).toBe('Ištrinti žemėlapį „Tarmės“?')
    expect(requests).toEqual([{url: '/map/map00001', method: 'DELETE'}])
    expect(rows().map((row) => cells(row)[0])).toEqual(['Žodžiai'])
  })

  test('asks about deleting without the markup of the name', async () => {
    await render([{...maps[0]!, name: '**Tarmės** a^^2^^'}])

    await remove()

    expect(confirm.mock.calls[0]![0]).toBe('Ištrinti žemėlapį „Tarmės a2“?')
  })

  test('keeps the map when deletion is not confirmed', async () => {
    confirm.mockReturnValue(false)
    await render(maps)

    await remove()

    expect(requests).toEqual([])
    expect(rows()).toHaveLength(2)
  })

  const sameBase: MapListItem[] = [
    {...maps[0]!, isDefault: true},
    {...maps[0]!, id: 'map00003', name: 'Kitas'},
    {...maps[1]!, isDefault: true},
    {...maps[1]!, id: 'map00004', name: 'Juodraštis'},
  ]
  const badged = () =>
    rows().map((row) => Boolean(row.querySelector('.list__default')))
  const setters = () =>
    rows().map((row) =>
      Array.from(row.querySelectorAll('button')).find(
        (button) => button.textContent === 'Nustatyti numatytuoju'
      )
    )

  test('badges the default maps, without actions for editors', async () => {
    await render(sameBase)

    expect(badged()).toEqual([true, false, true, false])
    expect(setters().some(Boolean)).toBe(false)
  })

  test('offers to set only published non-default maps as default', async () => {
    await render(sameBase, true)

    expect(setters().map(Boolean)).toEqual([false, true, false, false])
  })

  test('moves the badge within the base once set', async () => {
    await render(sameBase, true)

    await act(async () => setters()[1]!.click())

    expect(requests).toEqual([{url: '/map/map00003/default', method: 'PUT'}])
    expect(badged()).toEqual([false, true, true, false])
  })

  test('keeps the badge and says so when setting fails', async () => {
    spyOn(globalThis, 'fetch').mockImplementation(
      (async () => new Response(null, {status: 400})) as unknown as typeof fetch
    )
    await render(sameBase, true)

    await act(async () => setters()[1]!.click())

    expect(badged()).toEqual([true, false, true, false])
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Nepavyko nustatyti.'
    )
    expect(setters()[1]!.disabled).toBe(false)
  })

  test('keeps the map and says so when deleting fails', async () => {
    spyOn(globalThis, 'fetch').mockImplementation(
      (async () => new Response(null, {status: 404})) as unknown as typeof fetch
    )
    await render(maps)

    await remove()

    expect(rows()).toHaveLength(2)
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Nepavyko ištrinti.'
    )
  })
})
