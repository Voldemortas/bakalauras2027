import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {createMap} from 'src/routes/map/createMap.ts'
import {handleGeneratedSvg} from 'src/routes/map/mapArtifacts.tsx'
import type {BunRequest} from 'src/routes/types.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'
import {map} from './map.ts'
import {seedBase} from './seedBase.ts'

const BASE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path id="r_1" d="M0 0h10v10z"/><path id="r_2" d="M50 50h10v10z"/>
</svg>`
const SVG_URL = 'https://example.com/a.svg'

let database: Awaited<ReturnType<typeof useTestDatabase>>
let loadBase: () => Response

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
  mockSessions({writer: 'editor'})
  loadBase = () => new Response(BASE_SVG)
  spyOn(globalThis, 'fetch').mockImplementation((async () =>
    loadBase()) as unknown as typeof fetch)
})

afterEach(async () => {
  mock.restore()
  await database.cleanup()
})

const request = (id: string, session?: string) =>
  ({
    url: `http://localhost/map/${id}/svg`,
    params: {id},
    headers: new Headers(session ? {cookie: `session=${session}`} : {}),
  }) as unknown as BunRequest

const images = (svg: string) =>
  Array.from(svg.matchAll(/<image href="([^"]*)"/g), ([, href]) => href)

test('serves the generated svg of a map without the photo', async () => {
  const id = createMap(map, 'editor')

  const response = await handleGeneratedSvg(request(id))

  expect(response.status).toBe(200)
  expect(response.headers.get('Content-Type')).toBe(
    'image/svg+xml; charset=utf-8'
  )
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
  expect(response.headers.get('Content-Security-Policy')).toContain(
    "default-src 'none'"
  )
  const svg = await response.text()
  expect(svg).toStartWith('<svg ')
  expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"')
  expect(svg).toContain('<div xmlns="http://www.w3.org/1999/xhtml"')
  expect(svg).toContain('<title>Regionas 1</title>')
  expect(svg).toContain('<pattern ')
  expect(svg).toContain('Vienas')
  expect(images(svg)).toEqual([SVG_URL])
  expect(() => Bun.XML.parse(svg)).not.toThrow()
})

const partlyPainted = {
  ...map,
  legends: [{label: 'Vienas', color: '#ff0000', regions: ['reg00001']}],
}

test('stripes the regions without data and ends the legend with them', async () => {
  const id = createMap(partlyPainted, 'editor')

  const svg = await (await handleGeneratedSvg(request(id))).text()

  expect(svg).toContain('<pattern id="stripe-no-data"')
  expect(svg).toContain('fill="url(#stripe-no-data)"')
  expect(svg.indexOf('Nėra duomenų')).toBeGreaterThan(svg.indexOf('>Vienas<'))
  expect(() => Bun.XML.parse(svg)).not.toThrow()
})

test.each([
  ['it is turned off', {...partlyPainted, showNoData: false}],
  ['every region is painted', map],
])('has no stripes or row for no data when %s', async (_, shown) => {
  const id = createMap(shown, 'editor')

  const svg = await (await handleGeneratedSvg(request(id))).text()

  expect(svg).not.toContain('stripe-no-data')
  expect(svg).not.toContain('Nėra duomenų')
})

test('stays well formed with unusual characters in the texts', async () => {
  const id = createMap(
    {
      ...map,
      name: 'a < b & "c"\u000b',
    },
    'editor'
  )

  const svg = await (await handleGeneratedSvg(request(id))).text()

  expect(svg).toContain('a &lt; b &amp; &quot;c&quot;')
  expect(() => Bun.XML.parse(svg)).not.toThrow()
})

test('is not found for unknown and hidden maps', async () => {
  const id = createMap({...map, isPublished: false}, 'editor')

  expect((await handleGeneratedSvg(request('nope', 'writer'))).status).toBe(404)
  expect((await handleGeneratedSvg(request(id))).status).toBe(404)
  expect((await handleGeneratedSvg(request(id, 'writer'))).status).toBe(200)
})

test.each([
  ['is missing', () => new Response(BASE_SVG, {status: 404})],
  ['is not an svg', () => new Response('<html></html>')],
  [
    'has no size',
    () => new Response('<svg xmlns="http://www.w3.org/2000/svg"/>'),
  ],
])('fails when the base svg %s', async (_, response) => {
  loadBase = response
  const id = createMap(map, 'editor')

  await expect(handleGeneratedSvg(request(id))).rejects.toThrow(SVG_URL)
})
