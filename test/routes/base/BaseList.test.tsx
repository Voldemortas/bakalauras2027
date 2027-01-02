import {
  afterEach,
  beforeEach,
  describe,
  expect,
  spyOn,
  mock,
  test,
} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import BaseList from 'src/routes/base/BaseList.tsx'
import type {BaseListItem} from 'src/routes/base/getBaseListParams.ts'

const bases: BaseListItem[] = [
  {
    id: 'abc12345',
    name: 'Lietuva',
    regionCount: 700,
    userMapCount: 3,
    isPublished: true,
    isDefault: true,
    hasPublishedMap: true,
  },
  {
    id: 'def67890',
    name: 'Latvija',
    regionCount: 2,
    userMapCount: 0,
    isPublished: false,
    isDefault: false,
    hasPublishedMap: true,
  },
]

let container: HTMLDivElement
let root: Root

const render = (listed: BaseListItem[]) =>
  act(async () => root.render(<BaseList bases={listed} />))
const rows = () => Array.from(container.querySelectorAll('tbody tr'))
const cells = (row: Element) =>
  Array.from(row.querySelectorAll('th, td'), (cell) => cell.textContent)
const hrefs = (element: Element) =>
  Array.from(element.querySelectorAll('a'), (a) => a.getAttribute('href'))

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

describe('BaseList', () => {
  test('shows every base with its counts and publication', async () => {
    await render(bases)

    expect(rows().map((row) => cells(row).slice(0, 4))).toEqual([
      ['LietuvaNumatytasis', '700', '3', 'Taip'],
      ['Latvija', '2', '0', 'Ne'],
    ])
  })

  test('links to the preview and edit pages of each base', async () => {
    await render(bases)

    expect(rows().map(hrefs)).toEqual([
      ['/base/abc12345', '/base/abc12345/edit'],
      ['/base/def67890', '/base/def67890/edit'],
    ])
  })

  test('has a button to create a new base', async () => {
    for (const listed of [bases, []]) {
      await render(listed)

      expect(hrefs(container)).toContain('/base/new')
    }
  })

  test('says when there are no bases', async () => {
    await render([])

    expect(container.textContent).toContain('Pagrindų dar nėra.')
    expect(container.querySelector('table')).toBeNull()
  })

  const badged = () =>
    rows().map((row) => Boolean(row.querySelector('.list__default')))
  const setters = () =>
    rows().map((row) =>
      Array.from(row.querySelectorAll('button')).find(
        (button) => button.textContent === 'Nustatyti numatytuoju'
      )
    )

  test('moves the badge to the base set as default', async () => {
    const requests: string[] = []
    spyOn(globalThis, 'fetch').mockImplementation((async (url: string) => {
      requests.push(url)
      return new Response(null, {status: 204})
    }) as unknown as typeof fetch)
    await render(bases)
    expect(badged()).toEqual([true, false])
    expect(setters().map(Boolean)).toEqual([false, true])

    await act(async () => setters()[1]!.click())

    expect(requests).toEqual(['/base/def67890/default'])
    expect(badged()).toEqual([false, true])
    expect(setters().map(Boolean)).toEqual([true, false])
  })

  test('cannot set a base without published maps as default', async () => {
    await render([{...bases[1]!, hasPublishedMap: false}])

    expect(setters().some(Boolean)).toBe(false)
  })

  test('removes deleted bases from the list', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(true)
    spyOn(globalThis, 'fetch').mockImplementation(
      (async () => new Response(null, {status: 204})) as unknown as typeof fetch
    )
    await render(bases)
    const remove = () =>
      act(async () => rows()[0]!.querySelector('button')!.click())

    await remove()

    expect(confirm.mock.calls[0]![0]).toContain('žemėlapių: 3.')
    expect(rows().map((row) => cells(row)[0])).toEqual(['Latvija'])

    await act(async () =>
      Array.from(rows()[0]!.querySelectorAll('button'))
        .find((button) => button.textContent === 'Ištrinti')!
        .click()
    )

    expect(container.textContent).toContain('Pagrindų dar nėra.')
  })
})
