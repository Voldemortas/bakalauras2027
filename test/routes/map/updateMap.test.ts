import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createSession} from 'src/routes/login/auth.ts'
import {createMap} from 'src/routes/map/createMap.ts'
import {handleMapPut, updateMap} from 'src/routes/map/updateMap.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {map} from './map.ts'
import {seedBase} from './seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>
let mapId: string

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
  mapId = createMap(map, 'editor')
  database.db.query('UPDATE user_maps SET edited_at = 1').run()
})

afterEach(async () => {
  await database.cleanup()
})

const rows = (table: string) =>
  database.db.query(`SELECT * FROM ${table} ORDER BY rowid`).all()

const snapshot = () =>
  ['user_maps', 'map_tags', 'legends', 'region_legends'].map((table) =>
    rows(table)
  )

const changed = {
  ...map,
  name: 'Naujas',
  photoUrl: 'https://example.com/new.png',
  isPublished: false,
  showNoData: false,
  transform: {...map.transform, rotation: 5},
  alignmentPoints: [],
  legendArea: null,
  legends: [{label: 'Trys', color: '#0000ff', regions: ['reg00001']}],
}

function put(body: unknown, username?: string, id = mapId) {
  const cookie = username ? `session=${createSession(username)}` : ''
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return handleMapPut({
    headers: new Map([['cookie', cookie]]),
    params: {id},
    json: async () => JSON.parse(text),
  } as unknown as Request)
}

describe('handleMapPut', () => {
  test.each(['admin', 'editor'])('updates the map for %s', async (username) => {
    const response = await put(changed, username)

    expect(response.status).toBe(204)
    expect(rows('user_maps')).toEqual([
      expect.objectContaining({
        id: mapId,
        name: 'Naujas',
        map_photo_url: changed.photoUrl,
        transform: JSON.stringify(changed.transform),
        alignment_points: '[]',
        legend_area: null,
        created_by: 'editor',
        is_published: 0,
        show_no_data: 0,
      }),
    ])
    expect(
      (rows('user_maps')[0] as {edited_at: number}).edited_at
    ).toBeGreaterThan(1)
    const legends = rows('legends') as {id: string}[]
    expect(legends).toEqual([
      expect.objectContaining({label: 'Trys', map: mapId, position: 0}),
    ])
    expect(rows('region_legends')).toEqual([
      {legend: legends[0]!.id, region: 'reg00001'},
    ])
  })

  test('saves the code, source and tags, replacing the earlier ones', async () => {
    const details = {mapCode: 'K-1', source: 'Atlasas', tags: ['b', 'a']}
    await put({...changed, ...details}, 'editor')

    expect(rows('user_maps')).toEqual([
      expect.objectContaining({map_code: 'K-1', source: 'Atlasas'}),
    ])
    expect(rows('map_tags')).toEqual([
      {map: mapId, tag: 'b'},
      {map: mapId, tag: 'a'},
    ])

    await put({...changed, tags: ['c']}, 'editor')

    expect(rows('user_maps')).toEqual([
      expect.objectContaining({map_code: null, source: ''}),
    ])
    expect(rows('map_tags')).toEqual([{map: mapId, tag: 'c'}])
  })

  test('updates a map whose base is no longer published', async () => {
    database.db.query('UPDATE map_bases SET is_published = 0').run()

    expect((await put(changed, 'editor')).status).toBe(204)
  })

  test('is not found without a session or for an unknown map', async () => {
    const before = snapshot()

    expect((await put(changed)).status).toBe(404)
    expect((await put(changed, 'editor', 'nope')).status).toBe(404)
    expect(snapshot()).toEqual(before)
  })

  test('rejects invalid data, another base and foreign regions', async () => {
    seedBase(database.db, 'other001', {regions: ['reg00009']})
    const before = snapshot()

    for (const [body, error] of [
      ['{', 'Neteisingi duomenys.'],
      [{...changed, name: ''}, 'Įrašyk pavadinimą.'],
      [{...changed, baseId: 'other001'}, 'Pagrindo keisti negalima.'],
      [
        {
          ...changed,
          legends: [{label: 'a', color: '#000000', regions: ['reg00009']}],
        },
        'Yra šiam pagrindui nepriklausančių regionų.',
      ],
    ] as const) {
      const response = await put(body, 'editor')
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({errors: [error]})
    }
    expect(snapshot()).toEqual(before)
  })
})

test('updateMap changes nothing when a legend cannot be saved', () => {
  const before = snapshot()

  expect(() =>
    updateMap(mapId, changed, () => {
      throw new Error('broken')
    })
  ).toThrow('broken')
  expect(snapshot()).toEqual(before)
})
