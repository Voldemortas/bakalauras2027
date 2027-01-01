import {afterEach, beforeEach, expect, mock, test} from 'bun:test'
import {
  getGroupParams,
  getRegionParams,
  handleGroupData,
  handleRegionData,
  handleRegionsData,
} from 'src/routes/group/getGroupParams.ts'
import {MAX_GROUP_MAPS} from 'src/routes/group/groupCombos.ts'
import {MAX_SCORE} from 'src/routes/group/regionScores.ts'
import {createMap} from 'src/routes/map/createMap.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {mockSessions} from 'test/routes/login/mockSessions.ts'
import {map} from 'test/routes/map/map.ts'
import {seedBase} from 'test/routes/map/seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
  seedBase(database.db, 'base0002', {regions: ['reg00003']})
  mockSessions({writer: 'editor'})
})

afterEach(async () => {
  mock.restore()
  await database.cleanup()
})

const request = (maps: string, session?: string) =>
  ({
    url: `http://localhost/overlay/${maps}/json`,
    params: {maps},
    headers: new Headers(session ? {cookie: `session=${session}`} : {}),
  }) as unknown as BunRequest

const create = (changes: Partial<typeof map> = {}) =>
  createMap({...map, ...changes}, 'editor')

test('accumulates the maps in the requested order, each once', () => {
  const first = create({name: 'Pirmas', source: 'Atlasas'})
  const second = create({name: 'Antras', showNoData: false})

  const record = getGroupParams(request(`${second},${first},${second}`))!

  expect(record.base).toMatchObject({
    id: 'base0001',
    name: 'Lietuva',
    svgUrl: 'https://example.com/a.svg',
    legendArea: null,
    regions: [{id: 'reg00001'}, {id: 'reg00002'}],
  })
  expect(record.maps.map(({id}) => id)).toEqual([second, first])
  expect(record.maps.map(({showNoData}) => showNoData)).toEqual([false, true])
  expect(record.maps[0]).toMatchObject({
    photoUrl: map.photoUrl,
    transform: map.transform,
  })
  expect(record.maps[1]).toMatchObject({
    name: 'Pirmas',
    source: 'Atlasas',
    legends: [
      {label: 'Vienas', regions: ['reg00001', 'reg00002']},
      {label: 'Du', regions: ['reg00002']},
    ],
  })
  expect(
    record.combos.map(({values, regions}) => [values.length, regions])
  ).toEqual([
    [2, ['reg00001', 'reg00002']],
    [2, ['reg00002']],
    [2, ['reg00002']],
    [2, ['reg00002']],
  ])
})

test('is null for unknown maps and maps of another base', () => {
  const id = create()
  const other = create({
    baseId: 'base0002',
    legends: [{label: 'Kitas', color: '#000000', regions: ['reg00003']}],
  })

  expect(getGroupParams(request('nope'))).toBeNull()
  expect(getGroupParams(request(''))).toBeNull()
  expect(getGroupParams(request(`${id},nope`))).toBeNull()
  expect(getGroupParams(request(`${id},${other}`))).toBeNull()
})

test('is null for too many maps or combos of values', () => {
  const ids = Array.from({length: MAX_GROUP_MAPS + 1}, () => create())
  const values = Array.from({length: 30}, (_, index) => ({
    label: `${index}`,
    color: '#000000',
    regions: ['reg00001'],
  }))
  const crowded = [create({legends: values}), create({legends: values})]

  expect(getGroupParams(request(ids.slice(1).join()))).not.toBeNull()
  expect(getGroupParams(request(ids.join()))).toBeNull()
  expect(getGroupParams(request(crowded.join()))).toBeNull()
})

test('hides a group with an unpublished map from those not signed in', () => {
  const ids = `${create()},${create({isPublished: false})}`

  expect(getGroupParams(request(ids))).toBeNull()
  expect(getGroupParams(request(ids, 'writer'))).not.toBeNull()
})

test('serves the group as JSON readable by other sites', async () => {
  const id = create()

  const response = handleGroupData(request(id))

  expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  expect(await response.json()).toEqual(getGroupParams(request(id))!)
  const missing = handleGroupData(request('nope'))
  expect(missing.status).toBe(404)
  expect(missing.headers.get('Access-Control-Allow-Origin')).toBe('*')
})

const regionRequest = (maps: string, region?: string, session?: string) =>
  ({
    ...request(maps, session),
    params: region ? {maps, region} : {maps},
  }) as unknown as BunRequest

test('scores the regions against the main one, for any number of maps', async () => {
  const ids = Array.from({length: MAX_GROUP_MAPS + 1}, () => create())

  const record = getRegionParams(regionRequest(ids.join(), 'reg00001'))!

  expect(record.maps).toHaveLength(ids.length)
  expect(record.region).toBe('reg00001')
  expect(record.scores).toEqual({reg00001: 7, reg00002: 7})
  const response = handleRegionData(regionRequest(ids.join(), 'reg00001'))
  expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
  expect(await response.json()).toEqual(record)
  const group = handleRegionsData(regionRequest(ids.join()))
  expect(await group.json()).toEqual({base: record.base, maps: record.maps})
})

test('is null for a sum above the maximum, however many maps', () => {
  const only = (region: string) =>
    create({
      legends: [{label: 'Vienas', color: '#000000', regions: [region]}],
    })
  const allowed = Array.from({length: MAX_SCORE}, () => only('reg00001'))
  const ids = [...allowed, only('reg00002')]

  expect(
    getRegionParams(regionRequest(ids.join(), 'reg00001'))!.scores
  ).toEqual({reg00001: MAX_SCORE, reg00002: 0})

  const over = [...ids, only('reg00001')].join()
  expect(getRegionParams(regionRequest(over, 'reg00001'))).toBeNull()
  expect(getRegionParams(regionRequest(over, 'reg00002'))).not.toBeNull()
  expect(handleRegionsData(regionRequest(over)).status).toBe(200)
})

test('is null for a region outside the base or a hidden map', () => {
  const id = create()
  const hidden = create({isPublished: false})

  expect(getRegionParams(regionRequest(id, 'reg00003'))).toBeNull()
  expect(getRegionParams(regionRequest('nope', 'reg00001'))).toBeNull()
  expect(getRegionParams(regionRequest(hidden, 'reg00001'))).toBeNull()
  expect(
    getRegionParams(regionRequest(hidden, 'reg00001', 'writer'))
  ).not.toBeNull()
})
