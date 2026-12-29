import {afterEach, beforeEach, expect, test} from 'bun:test'
import {createMap} from 'src/routes/map/createMap.ts'
import {
  getMapCopyParams,
  getMapNewParams,
} from 'src/routes/map/getMapNewParams.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {map} from './map.ts'
import {POINTS, seedBase} from './seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
})

afterEach(async () => {
  await database.cleanup()
})

const copyParams = (id: string) =>
  getMapCopyParams({params: {id}} as unknown as Request)

test('lists no bases when there are none', () => {
  expect(getMapNewParams()).toEqual({bases: [], tagHints: []})
})

test('hints every used tag once, sorted by the Lithuanian alphabet', () => {
  seedBase(database.db)
  createMap({...map, tags: ['žemaičiai', 'dzūkai']}, 'editor')
  createMap(
    {...map, isPublished: false, tags: ['dzūkai', 'šiauliškiai', 'tarmės']},
    'editor'
  )

  expect(getMapNewParams().tagHints).toEqual([
    'dzūkai',
    'šiauliškiai',
    'tarmės',
    'žemaičiai',
  ])
})

test('hints a tag once however it is capitalised', () => {
  seedBase(database.db)
  createMap({...map, tags: ['Šiauliai', 'Tarmės']}, 'editor')
  createMap({...map, tags: ['šiauliai', 'TARMĖS']}, 'editor')

  expect(getMapNewParams().tagHints).toEqual(['Šiauliai', 'Tarmės'])
})

test('lists published bases by name with points and regions', () => {
  seedBase(database.db, 'base0002', {name: 'Žemaitija', regions: []})
  seedBase(database.db, 'base0001', {name: 'Aukštaitija'})
  seedBase(database.db, 'base0003', {isPublished: false, regions: []})

  expect(getMapNewParams().bases).toEqual([
    {
      id: 'base0001',
      name: 'Aukštaitija',
      svgUrl: 'https://example.com/a.svg',
      points: POINTS,
      legendArea: null,
      specialCharacters: '',
      regions: [
        {id: 'reg00001', code: '1', name: 'Regionas 1'},
        {id: 'reg00002', code: '2', name: 'Regionas 2'},
      ],
    },
    expect.objectContaining({id: 'base0002', regions: []}),
  ])
})

test('gives the values of the map being copied with the new map params', () => {
  seedBase(database.db)
  const source = {...map, mapCode: 'K-1', source: 'Atlasas', tags: ['b', 'a']}
  const id = createMap(source, 'editor')

  expect(copyParams(id)).toEqual({
    ...getMapNewParams(),
    copy: {
      ...source,
      legends: source.legends.map((legend) => ({
        ...legend,
        id: expect.any(String),
      })),
    },
  })
})

test('is null when the map to copy does not exist', () => {
  expect(copyParams('nope')).toBeNull()
})
