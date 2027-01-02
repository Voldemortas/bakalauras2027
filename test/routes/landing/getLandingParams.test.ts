import {afterEach, beforeEach, expect, mock, test} from 'bun:test'
import {
  getLandingParams,
  getMapLandingParams,
} from 'src/routes/landing/getLandingParams.ts'
import {createMap} from 'src/routes/map/createMap.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'
import {map} from 'test/routes/map/map.ts'
import {seedBase} from 'test/routes/map/seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
  database.db.run(
    `INSERT INTO users (username, password_hash, role, disclosed_info)
    VALUES ('rasa', 'x', 'editor', 'Rasa Rasaitė, VU')`
  )
  mockSessions({writer: 'editor'})
})

afterEach(async () => {
  mock.restore()
  await database.cleanup()
})

const params = (session?: string) =>
  getLandingParams({
    headers: new Headers(session ? {cookie: `session=${session}`} : {}),
  } as unknown as Request)

test('lists a map with what it can be searched and described by', () => {
  const id = createMap(
    {...map, mapCode: 'LKA-I-014', tags: ['Fonetika', 'Dvibalsiai']},
    'rasa'
  )

  expect(params()).toEqual({
    canEdit: false,
    defaultBaseId: null,
    maps: [
      {
        id,
        name: 'Tarmės',
        mapCode: 'LKA-I-014',
        tags: ['Fonetika', 'Dvibalsiai'],
        legends: ['Vienas', 'Du'],
        baseId: 'base0001',
        baseName: 'Lietuva',
        regionCount: 2,
        paintedCount: 2,
        author: 'Rasa Rasaitė, VU',
        editedAt: expect.any(Number),
        isPublished: true,
        isDefault: false,
      },
    ],
  })
})

test('counts only the regions having a legend value', () => {
  createMap(
    {
      ...map,
      legends: [{label: 'A', color: '#000000', regions: ['reg00001']}],
    },
    'editor'
  )

  expect(params().maps[0]).toMatchObject({regionCount: 2, paintedCount: 1})
})

test('orders by code naturally, then by name, with uncoded maps last', () => {
  for (const [name, mapCode] of [
    ['Žalia', ''],
    ['Antra', ''],
    ['Dešimta', 'LKA-10'],
    ['Devinta', 'LKA-9'],
  ] as const) {
    createMap({...map, name, mapCode}, 'editor')
  }

  expect(params().maps.map(({name}) => name)).toEqual([
    'Devinta',
    'Dešimta',
    'Antra',
    'Žalia',
  ])
})

test('tells the default base and the default maps', () => {
  const id = createMap(map, 'editor')
  database.db.run('UPDATE user_maps SET is_default = 1')
  database.db.run('UPDATE map_bases SET is_default = 1')

  expect(params().defaultBaseId).toBe('base0001')
  expect(params().maps).toMatchObject([{id, isDefault: true}])
})

test('lists unpublished maps only to those signed in', () => {
  createMap({...map, isPublished: false}, 'editor')

  expect(params().maps).toEqual([])
  expect(params('writer').maps).toHaveLength(1)
})

const mapPage = (id: string, session?: string) =>
  getMapLandingParams({
    params: {id},
    headers: new Headers(session ? {cookie: `session=${session}`} : {}),
  } as unknown as Request)

test('opens the list at a map', () => {
  const id = createMap(map, 'editor')

  expect(mapPage(id)).toEqual({...params(), mapId: id})
})

test('has no page for an unknown map', () => {
  expect(mapPage('nope', 'writer')).toBeNull()
})

test('has a page of an unpublished map only for those signed in', () => {
  const id = createMap({...map, isPublished: false}, 'editor')

  expect(mapPage(id)).toBeNull()
  expect(mapPage(id, 'writer')).toMatchObject({mapId: id, canEdit: true})
  expect(mapPage(id, 'writer')!.maps[0]).toMatchObject({isPublished: false})
})

test('never sends the username or the tags of hidden maps', () => {
  createMap({...map, isPublished: false, tags: ['slapta']}, 'rasa')
  const id = createMap(map, 'rasa')

  const sent = JSON.stringify(mapPage(id))

  expect(sent).not.toContain('"rasa"')
  expect(sent).not.toContain('slapta')
})

test('has no author without disclosed info', () => {
  createMap(map, 'rasa')
  database.db.run('UPDATE users SET disclosed_info = NULL')
  expect(params().maps[0]!.author).toBeNull()

  database.db.run('DELETE FROM users')
  expect(params().maps[0]!.author).toBeNull()
})

test('opens the map at a region of its base', () => {
  const id = createMap(map, 'editor')
  const regionOf = (region: string) =>
    getMapLandingParams({
      params: {id, region},
      headers: new Headers(),
    } as unknown as Request)

  expect(regionOf('reg00001')).toMatchObject({region: 'reg00001'})
  expect(regionOf('nope')).toBeNull()
})
