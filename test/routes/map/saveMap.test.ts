import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createSession} from 'src/routes/login/auth.ts'
import {createMap} from 'src/routes/map/createMap.ts'
import {handleMapPost} from 'src/routes/map/saveMap.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {map} from './map.ts'
import {seedBase} from './seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
})

afterEach(async () => {
  await database.cleanup()
})

const rows = (table: string) =>
  database.db.query(`SELECT * FROM ${table} ORDER BY rowid`).all()

const id = expect.stringMatching(/^[1-9A-HJ-NP-Za-km-z]{8}$/)

function post(body: unknown, username?: string) {
  const cookie = username ? `session=${createSession(username)}` : ''
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return handleMapPost({
    headers: new Map([['cookie', cookie]]),
    json: async () => JSON.parse(text),
  } as unknown as Request)
}

describe('createMap', () => {
  test('saves the map, its legends in order and their regions', () => {
    const before = Date.now()
    const mapId = createMap(map, 'editor')

    expect(rows('user_maps')).toEqual([
      {
        id: mapId,
        name: map.name,
        map_base: map.baseId,
        map_photo_url: map.photoUrl,
        source: '',
        map_code: null,
        transform: JSON.stringify(map.transform),
        alignment_points: JSON.stringify(map.alignmentPoints),
        legend_area: JSON.stringify(map.legendArea),
        created_by: 'editor',
        edited_at: expect.any(Number),
        is_published: 1,
        is_default: 0,
        show_no_data: 1,
      },
    ])
    expect(
      (rows('user_maps')[0] as {edited_at: number}).edited_at
    ).toBeGreaterThanOrEqual(before)
    const legends = rows('legends') as (Record<string, unknown> & {
      id: string
    })[]
    expect(legends).toEqual([
      {id, label: 'Vienas', color: '#ff0000', map: mapId, position: 0},
      {id, label: 'Du', color: '#00ff00', map: mapId, position: 1},
    ])
    const [first, second] = legends.map((legend) => legend.id)
    expect(rows('region_legends')).toEqual([
      {legend: first, region: 'reg00001'},
      {legend: first, region: 'reg00002'},
      {legend: second, region: 'reg00002'},
    ])
  })

  test('saves the code, source and tags in order', () => {
    const details = {mapCode: 'K-1', source: 'Atlasas', tags: ['b', 'a']}
    const mapId = createMap({...map, ...details}, 'editor')

    expect(rows('user_maps')).toEqual([
      expect.objectContaining({map_code: 'K-1', source: 'Atlasas'}),
    ])
    expect(rows('map_tags')).toEqual([
      {map: mapId, tag: 'b'},
      {map: mapId, tag: 'a'},
    ])
  })

  test('saves that the regions without data are not shown', () => {
    createMap({...map, showNoData: false}, 'editor')

    expect(rows('user_maps')).toEqual([
      expect.objectContaining({show_no_data: 0}),
    ])
  })

  test('stores a missing legend area as null', () => {
    createMap({...map, legendArea: null}, 'editor')

    expect(rows('user_maps')).toEqual([
      expect.objectContaining({legend_area: null}),
    ])
  })

  test('saves nothing when a legend cannot be saved', () => {
    const tagged = {...map, tags: ['a']}
    let calls = 0
    const next = () => {
      if (++calls === 3) throw new Error('broken')
      return `id${calls}`
    }

    expect(() => createMap(tagged, 'editor', next)).toThrow('broken')
    for (const table of [
      'user_maps',
      'map_tags',
      'legends',
      'region_legends',
    ]) {
      expect(rows(table)).toEqual([])
    }
  })
})

describe('handleMapPost', () => {
  test.each(['admin', 'editor'])('creates a map for %s', async (username) => {
    const response = await post(map, username)

    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({id})
    expect(rows('user_maps')).toEqual([
      expect.objectContaining({created_by: username}),
    ])
  })

  test('is not found without a session', async () => {
    expect((await post(map)).status).toBe(404)
    expect(rows('user_maps')).toEqual([])
  })

  test('rejects unreadable and incomplete data', async () => {
    for (const body of ['{', {name: 'x'}]) {
      const response = await post(body, 'editor')
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({errors: ['Neteisingi duomenys.']})
    }
    const response = await post({...map, name: ''}, 'editor')
    expect(await response.json()).toEqual({errors: ['Įrašyk pavadinimą.']})
    expect(rows('user_maps')).toEqual([])
  })

  test('rejects missing and unpublished bases', async () => {
    seedBase(database.db, 'hidden01', {isPublished: false, regions: []})

    for (const baseId of ['nope', 'hidden01']) {
      const response = await post({...map, baseId}, 'editor')
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({errors: ['Pagrindas nerastas.']})
    }
    expect(rows('user_maps')).toEqual([])
  })

  test('rejects regions of another base', async () => {
    seedBase(database.db, 'other001', {regions: ['reg00009']})
    const legends = [{label: 'a', color: '#000000', regions: ['reg00009']}]

    const response = await post({...map, legends}, 'editor')

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      errors: ['Yra šiam pagrindui nepriklausančių regionų.'],
    })
    expect(rows('user_maps')).toEqual([])
  })
})
