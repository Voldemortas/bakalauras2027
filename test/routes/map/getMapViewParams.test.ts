import {afterEach, beforeEach, expect, mock, test} from 'bun:test'
import {createMap} from 'src/routes/map/createMap.ts'
import {
  getMapViewParams,
  handleMapData,
} from 'src/routes/map/getMapViewParams.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'
import {map} from './map.ts'
import {seedBase} from './seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
  database.db
    .query(
      "INSERT INTO users (username, password_hash, role, disclosed_info) VALUES ('rasa', 'x', 'editor', 'Rasa Rasaitė, VU')"
    )
    .run()
  mockSessions({writer: 'editor', boss: 'admin'})
})

afterEach(async () => {
  mock.restore()
  await database.cleanup()
})

const params = (id: string, session?: string) =>
  getMapViewParams({
    params: {id},
    headers: new Headers(session ? {cookie: `session=${session}`} : {}),
  } as unknown as Request)

test('is null for an unknown map', () => {
  expect(params('nope', 'writer')).toBeNull()
})

test('sends the code and tags of a published map to anyone', () => {
  const id = createMap(
    {...map, mapCode: 'LKA-I-014', tags: ['Fonetika', 'Dvibalsiai']},
    'rasa'
  )

  expect(params(id)).toMatchObject({
    id,
    map: {
      name: 'Tarmės',
      mapCode: 'LKA-I-014',
      tags: ['Fonetika', 'Dvibalsiai'],
      photoUrl: map.photoUrl,
      transform: map.transform,
      legends: [{label: 'Vienas'}, {label: 'Du'}],
    },
    base: {
      svgUrl: 'https://example.com/a.svg',
      regions: [{id: 'reg00001'}, {id: 'reg00002'}],
    },
  })
})

test('sends the sources to anyone', () => {
  const id = createMap({...map, source: 'Atlasas\nArchyvas'}, 'rasa')

  expect(params(id)).toMatchObject({map: {source: 'Atlasas\nArchyvas'}})
})

test.each([true, false])('tells that no data is shown: %s', (showNoData) => {
  const id = createMap({...map, showNoData}, 'rasa')

  expect(params(id)?.map.showNoData).toBe(showNoData)
  expect(params(id)?.map.legends).toHaveLength(map.legends.length)
})

test('hides an unpublished map from those not signed in', () => {
  const id = createMap({...map, isPublished: false}, 'rasa')

  expect(params(id)).toBeNull()
  expect(params(id, 'writer')).not.toBeNull()
})

test('serves the view of a map as JSON, hiding it like the page', async () => {
  const id = createMap({...map, isPublished: false}, 'rasa')
  const data = (session?: string) =>
    handleMapData({
      params: {id},
      headers: new Headers(session ? {cookie: `session=${session}`} : {}),
    } as unknown as BunRequest)

  expect(data().status).toBe(404)
  const response = data('writer')
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  expect(await response.json()).toEqual(params(id, 'writer')!)
})

test('lets other sites read the JSON, including that a map is missing', () => {
  const id = createMap(map, 'rasa')
  const origin = (mapId: string) =>
    handleMapData({
      url: `http://localhost/map/${mapId}/json`,
      params: {id: mapId},
      headers: new Headers(),
    } as unknown as BunRequest).headers.get('Access-Control-Allow-Origin')

  expect(origin(id)).toBe('*')
  expect(origin('nope')).toBe('*')
})
