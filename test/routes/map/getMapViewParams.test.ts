import {afterEach, beforeEach, expect, mock, test} from 'bun:test'
import {createMap} from 'src/routes/map/createMap.ts'
import {
  getMapPageParams,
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
      url: `http://localhost/map/${mapId}/data.json`,
      params: {id: mapId},
      headers: new Headers(),
    } as unknown as BunRequest).headers.get('Access-Control-Allow-Origin')

  expect(origin(id)).toBe('*')
  expect(origin('nope')).toBe('*')
})

const page = (id: string, session?: string) =>
  getMapPageParams({
    params: {id},
    headers: new Headers(session ? {cookie: `session=${session}`} : {}),
  } as unknown as Request)

test('has no page for an unknown map', () => {
  expect(page('nope', 'boss')).toBeNull()
})

test('adds the author and edit date for the page, without editing', () => {
  const id = createMap(map, 'rasa')

  expect(page(id)).toEqual({
    ...params(id)!,
    details: {
      editedAt: expect.any(Number),
      author: 'Rasa Rasaitė, VU',
      isPublished: true,
      canEdit: false,
    },
  })
})

test.each(['writer', 'boss'])('lets %s edit', (session) => {
  const id = createMap({...map, isPublished: false}, 'rasa')

  expect(page(id, session)).toMatchObject({
    details: {isPublished: false, canEdit: true},
  })
})

test('hides the page of an unpublished map from those not signed in', () => {
  const id = createMap({...map, isPublished: false}, 'rasa')

  expect(page(id)).toBeNull()
  expect(page(id, 'unknown')).toBeNull()
})

test('never sends the username or the tags of other maps', () => {
  createMap({...map, isPublished: false, tags: ['slapta']}, 'rasa')
  const id = createMap(map, 'rasa')

  for (const session of [undefined, 'boss']) {
    const sent = JSON.stringify(page(id, session))
    expect(sent).not.toContain('"rasa"')
    expect(sent).not.toContain('slapta')
  }
})

test('has no author without disclosed info', () => {
  const id = createMap(map, 'rasa')
  database.db.query('UPDATE users SET disclosed_info = NULL').run()

  expect(page(id)).toMatchObject({details: {author: null}})
  database.db.query('DELETE FROM users').run()

  expect(page(id)).toMatchObject({details: {author: null}})
})
