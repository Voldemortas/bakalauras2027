import {afterEach, beforeEach, expect, mock, test} from 'bun:test'
import {
  getCombosPageParams,
  getSimilarityPageParams,
} from 'src/routes/group/getGroupPageParams.ts'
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

const request = (params: object) =>
  ({params, headers: new Headers()}) as unknown as Request

test('selects the listed maps of the link once, in its order', () => {
  const first = createMap(map, 'editor')
  const second = createMap(map, 'editor')
  const hidden = createMap({...map, isPublished: false}, 'editor')
  const maps = `${second},nope,${hidden},${first},${second}`

  expect(getCombosPageParams(request({maps}))).toMatchObject({
    mode: 'combos',
    selectedIds: [second, first],
  })
})

test('selects only maps of the base of the first one', () => {
  const first = createMap(map, 'editor')
  const other = createMap(map, 'editor')
  seedBase(database.db, 'base0002', {name: 'Latvija', regions: []})
  database.db.run("UPDATE user_maps SET map_base = 'base0002' WHERE id = ?", [
    other,
  ])

  expect(
    getCombosPageParams(request({maps: `${first},${other}`}))!.selectedIds
  ).toEqual([first])
})

test('selects the point of the base', () => {
  const maps = createMap(map, 'editor')
  const regionOf = (region?: string) =>
    getSimilarityPageParams(request({maps, region}))?.region

  expect(getSimilarityPageParams(request({maps}))).toMatchObject({
    mode: 'similarity',
    selectedIds: [maps],
  })
  expect(regionOf('reg00001')).toBe('reg00001')
  expect(getSimilarityPageParams(request({maps, region: 'nope'}))).toBeNull()
  expect(
    getSimilarityPageParams(request({maps: 'nope', region: 'nope'}))
  ).toMatchObject({selectedIds: []})
})

test('tells the default base to the linked pages', () => {
  const maps = createMap(map, 'editor')
  database.db.run('UPDATE map_bases SET is_default = 1')

  expect(getCombosPageParams(request({maps}))!.defaultBaseId).toBe('base0001')
})

test('selects the point of the combos too', () => {
  const maps = createMap(map, 'editor')

  expect(getCombosPageParams(request({maps, region: 'reg00002'}))!.region).toBe(
    'reg00002'
  )
})
