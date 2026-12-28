import {afterEach, beforeEach, expect, mock, test} from 'bun:test'
import {getLandingParams} from 'src/routes/landing/getLandingParams.ts'
import {createMap} from 'src/routes/map/createMap.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'
import {map} from 'test/routes/map/map.ts'
import {seedBase} from 'test/routes/map/seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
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
    'editor'
  )

  expect(params()).toEqual({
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

test('lists unpublished maps only to those signed in', () => {
  createMap({...map, isPublished: false}, 'editor')

  expect(params().maps).toEqual([])
  expect(params('writer').maps).toHaveLength(1)
})
