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
import BasePreview from 'src/routes/base/BasePreview.tsx'
import {draft} from 'test/routes/base/draft.ts'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 20"/>`

let container: HTMLDivElement
let root: Root
let requests: {url: string; method?: string}[]
let loadSvg: () => Promise<Response>

const render = (base = draft, userMapCount = 3) =>
  act(async () =>
    root.render(
      <BasePreview id="abc12345" base={base} userMapCount={userMapCount} />
    )
  )
const text = (selector: string) =>
  Array.from(container.querySelectorAll(selector), (node) => node.textContent)
const link = (label: string) =>
  Array.from(container.querySelectorAll('a'))
    .find((a) => a.textContent === label)
    ?.getAttribute('href')
const alert = () => container.querySelector('[role="alert"]')?.textContent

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

describe('BasePreview', () => {
  test('shows the name, svg url and publication', async () => {
    await render()

    expect(text('h1')).toEqual(['Lietuva'])
    expect(link(draft.svgUrl)).toBe(draft.svgUrl)
    expect(text('.base-preview__value')).toEqual([draft.svgUrl, 'Taip', '–'])

    await render({...draft, isPublished: false})

    expect(text('.base-preview__value')[1]).toBe('Ne')
  })

  test('draws the svg with numbered and described points', async () => {
    await render()

    expect(requests).toEqual([{url: draft.svgUrl, method: undefined}])
    const map = container.querySelector('.base-preview__canvas')!
    expect(map.getAttribute('viewBox')).toBe('0 0 10 20')
    expect(map.querySelector('image')?.getAttribute('href')).toBe(draft.svgUrl)
    expect(
      Array.from(map.querySelectorAll('circle'), (circle) => [
        circle.getAttribute('cx'),
        circle.getAttribute('cy'),
      ])
    ).toEqual([
      ['1', '2'],
      ['3.5', '4'],
      ['5', '6'],
    ])
    expect(text('.base-marker__number')).toEqual(['1', '2', '3'])
    expect(text('.base-preview__label')).toEqual(['A', 'B', 'C'])
  })

  test('lists the point descriptions below the map', async () => {
    await render()

    expect(text('.base-preview__points li')).toEqual(['A', 'B', 'C'])
  })

  test('lists the point descriptions even if the svg fails', async () => {
    loadSvg = async () => new Response('', {status: 404})
    await render()

    expect(text('.base-preview__points li')).toEqual(['A', 'B', 'C'])
  })

  test('lists the region count, codes and names', async () => {
    await render()

    expect(container.textContent).toContain('Regionų: 2')
    expect(
      Array.from(container.querySelectorAll('tbody tr'), (row) =>
        Array.from(row.children, (cell) => cell.textContent)
      )
    ).toEqual([
      ['1', 'Nida'],
      ['2', 'Juodkrantė'],
    ])
  })

  test.each([
    async () => new Response('', {status: 404}),
    async () => new Response('<html></html>'),
    async () => new Response('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    async () => {
      throw new TypeError('offline')
    },
  ])('says when the svg cannot be shown', async (fail) => {
    loadSvg = fail
    await render()

    expect(alert()).toBe('Nepavyko įkelti SVG.')
    expect(container.querySelector('.base-preview__canvas')).toBeNull()
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2)
  })

  test('says that the svg is loading', async () => {
    loadSvg = () => new Promise(() => {})
    await render()

    expect(container.textContent).toContain('Įkeliama…')
    expect(alert()).toBeUndefined()
  })

  test('links to the edit page and the list', async () => {
    await render()

    expect(link('Redaguoti')).toBe('/base/abc12345/edit')
    expect(link('Grįžti į sąrašą')).toBe('/base/list')
  })

  test('returns to the list after deleting the base', async () => {
    const confirm = spyOn(window, 'confirm').mockReturnValue(true)
    const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
    await render()

    await act(async () =>
      container
        .querySelector<HTMLButtonElement>('button.button--danger')!
        .click()
    )

    expect(confirm.mock.calls[0]![0]).toContain('žemėlapių: 3.')
    expect(requests.at(-1)).toEqual({url: '/base/abc12345', method: 'DELETE'})
    expect(assign).toHaveBeenCalledWith('/base/list')
  })
})
