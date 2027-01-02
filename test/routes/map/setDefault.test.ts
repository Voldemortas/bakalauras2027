import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createMap} from 'src/routes/map/createMap.ts'
import {updateMap} from 'src/routes/map/updateMap.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {request, send} from 'test/routes/base/helpers.ts'
import {map} from './map.ts'
import {seedBase} from './seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
  seedBase(database.db, 'base0002', {regions: ['reg00003']})
})

afterEach(async () => {
  await database.cleanup()
})

const other = {...map, baseId: 'base0002', legends: []}

const setMap = (id: string, username?: string) =>
  send('/map/:id/default', 'PUT', request(username, {params: {id}}))
const setBase = (id: string, username?: string) =>
  send('/base/:id/default', 'PUT', request(username, {params: {id}}))
const defaults = (table: 'user_maps' | 'map_bases') =>
  database.db
    .query<{id: string}, []>(`SELECT id FROM ${table} WHERE is_default`)
    .all()
    .map(({id}) => id)
    .sort()

describe('PUT /map/:id/default', () => {
  test('replaces the default of the same base only', async () => {
    const first = createMap(map, 'editor')
    const second = createMap(map, 'editor')
    const elsewhere = createMap(other, 'editor')

    await setMap(first, 'admin')
    await setMap(elsewhere, 'admin')
    const response = await setMap(second, 'admin')

    expect(response.status).toBe(204)
    expect(defaults('user_maps')).toEqual([second, elsewhere].sort())
  })

  test('is not found for anyone but an admin', async () => {
    const id = createMap(map, 'editor')

    for (const username of [undefined, 'editor']) {
      expect((await setMap(id, username)).status).toBe(404)
    }
    expect(defaults('user_maps')).toEqual([])
  })

  test('is not found for an unknown map', async () => {
    expect((await setMap('nope', 'admin')).status).toBe(404)
  })

  test('rejects an unpublished map, keeping the previous default', async () => {
    const shown = createMap(map, 'editor')
    await setMap(shown, 'admin')
    const hidden = createMap({...map, isPublished: false}, 'editor')

    const response = await setMap(hidden, 'admin')

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      errors: ['Numatytasis gali būti tik paskelbtas žemėlapis.'],
    })
    expect(defaults('user_maps')).toEqual([shown])
  })

  test('is kept by an edit and not copied to a new map', async () => {
    const id = createMap(map, 'editor')
    await setMap(id, 'admin')

    updateMap(id, map)
    createMap(map, 'editor')

    expect(defaults('user_maps')).toEqual([id])
  })
})

describe('PUT /base/:id/default', () => {
  test('replaces the previous default base', async () => {
    createMap(map, 'editor')
    createMap(other, 'editor')

    await setBase('base0001', 'admin')
    const response = await setBase('base0002', 'admin')

    expect(response.status).toBe(204)
    expect(defaults('map_bases')).toEqual(['base0002'])
  })

  test('is not found for anyone but an admin', async () => {
    createMap(map, 'editor')

    for (const username of [undefined, 'editor']) {
      expect((await setBase('base0001', username)).status).toBe(404)
    }
    expect(defaults('map_bases')).toEqual([])
  })

  test('is not found for an unknown base', async () => {
    expect((await setBase('nope', 'admin')).status).toBe(404)
  })

  test('rejects a base without published maps', async () => {
    createMap(map, 'editor')
    await setBase('base0001', 'admin')
    createMap({...other, isPublished: false}, 'editor')

    const response = await setBase('base0002', 'admin')

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      errors: ['Numatytasis gali būti tik pagrindas su paskelbtu žemėlapiu.'],
    })
    expect(defaults('map_bases')).toEqual(['base0001'])
  })
})
