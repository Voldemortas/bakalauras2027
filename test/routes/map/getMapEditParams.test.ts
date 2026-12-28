import {afterEach, beforeEach, expect, test} from 'bun:test'
import {createMap} from 'src/routes/map/createMap.ts'
import {getMapEditParams} from 'src/routes/map/getMapEditParams.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {map} from './map.ts'
import {POINTS, seedBase} from './seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
})

afterEach(async () => {
  await database.cleanup()
})

const params = (id: string) =>
  getMapEditParams({params: {id}} as unknown as Request)

test('is null for an unknown map', () => {
  expect(params('nope')).toBeNull()
})

test('returns the saved map with its legends in order and its base', () => {
  const id = createMap(map, 'editor')

  expect(params(id)).toEqual({
    id,
    map: {
      ...map,
      legends: map.legends.map((legend) => ({
        ...legend,
        id: expect.any(String),
      })),
    },
    base: {
      id: 'base0001',
      name: 'Lietuva',
      svgUrl: 'https://example.com/a.svg',
      points: POINTS,
      legendArea: null,
      specialCharacters: '',
      regions: [
        {id: 'reg00001', code: '1', name: 'Regionas 1'},
        {id: 'reg00002', code: '2', name: 'Regionas 2'},
      ],
    },
  })
})

test('keeps the base of a map after the base is unpublished', () => {
  const id = createMap({...map, legendArea: null}, 'editor')
  database.db.query('UPDATE map_bases SET is_published = 0').run()

  expect(params(id)).toMatchObject({
    map: {legendArea: null},
    base: {id: 'base0001'},
  })
})
