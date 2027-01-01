import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {comboColor} from 'src/routes/group/comboColor.ts'
import getCividisValue from 'src/routes/group/cividis.ts'
import {
  handleGroupSvg,
  handleRegionSvg,
} from 'src/routes/group/groupArtifacts.tsx'
import {createMap} from 'src/routes/map/createMap.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {map} from 'test/routes/map/map.ts'
import {seedBase} from 'test/routes/map/seedBase.ts'

const BASE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path id="r_1" d="M0 0h10v10z"/><path id="r_2" d="M50 50h10v10z"/>
</svg>`

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
  spyOn(globalThis, 'fetch').mockImplementation(
    (async () => new Response(BASE_SVG)) as unknown as typeof fetch
  )
})

afterEach(async () => {
  mock.restore()
  await database.cleanup()
})

const request = (maps: string) =>
  ({
    url: `http://localhost/overlay/${maps}/svg`,
    params: {maps},
    headers: new Headers(),
  }) as unknown as BunRequest

test('serves the generated svg of a group, colored by combos', async () => {
  const ids = [
    createMap({...map, mapCode: 'A-1'}, 'editor'),
    createMap({...map, mapCode: 'A-2'}, 'editor'),
  ]

  const response = await handleGroupSvg(request(ids.join()))

  expect(response.status).toBe(200)
  expect(response.headers.get('Content-Type')).toBe(
    'image/svg+xml; charset=utf-8'
  )
  const svg = await response.text()
  expect(svg).toContain(`fill="${comboColor(0)}"`)
  expect(svg).toContain(`fill="${comboColor(1)}"`)
  expect(svg).toContain('Vienas (A-1) + Vienas (A-2)')
  expect(svg).toContain('translate(0 0) rotate(0) scale(1 1)')
  expect(() => Bun.XML.parse(svg)).not.toThrow()
})

test.each([
  [true, true, true],
  [true, false, false],
])(
  'stripes regions empty in all maps when they show no data: %s, %s',
  async (first, second, isStriped) => {
    const legends = [{label: 'Vienas', color: '#000000', regions: ['reg00001']}]
    const ids = [first, second].map((showNoData) =>
      createMap({...map, legends, showNoData}, 'editor')
    )

    const svg = await (await handleGroupSvg(request(ids.join()))).text()

    expect(svg.includes('fill="url(#stripe-no-data)"')).toBe(isStriped)
    expect(svg.includes('Nėra duomenų')).toBe(isStriped)
  }
)

test('is not found for an unknown group', async () => {
  expect((await handleGroupSvg(request('nope'))).status).toBe(404)
})

test('serves the svg of a region, colored by similarity', async () => {
  const id = createMap(
    {
      ...map,
      legends: [{label: 'Vienas', color: '#000000', regions: ['reg00001']}],
    },
    'editor'
  )
  const regionSvg = (region: string) =>
    handleRegionSvg({
      ...request(id),
      params: {maps: id, region},
    } as unknown as BunRequest)

  const svg = await (await regionSvg('reg00001')).text()

  expect(svg).toContain(`fill="${getCividisValue(1)!}"`)
  expect(svg).toContain(`fill="${getCividisValue(0)!}"`)
  expect(svg).toContain('1 / 1')
  expect(svg).toContain('Panašumas su:')
  expect(svg.match(/class="map-canvas__outline"/g)).toHaveLength(1)
  expect(svg).toMatch(
    /<path class="map-canvas__outline" d="M0 0h10v10z"[^>]*stroke="#191c19"/
  )
  expect(() => Bun.XML.parse(svg)).not.toThrow()
  expect((await regionSvg('nope')).status).toBe(404)
})
