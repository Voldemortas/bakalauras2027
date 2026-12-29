import {afterEach, beforeEach, expect, mock, test} from 'bun:test'
import {
  getGroupParams,
  handleGroupData,
} from 'src/routes/group/getGroupParams.ts'
import {MAX_GROUP_MAPS} from 'src/routes/group/groupCombos.ts'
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
    url: `http://localhost/group/${maps}/all/data.json`,
    params: {maps},
    headers: new Headers(session ? {cookie: `session=${session}`} : {}),
  }) as unknown as BunRequest

const create = (changes: Partial<typeof map> = {}) =>
  createMap({...map, ...changes}, 'editor')

test('accumulates the maps in the requested order, each once', () => {
  const first = create({name: 'Pirmas', source: 'Atlasas'})
  const second = create({name: 'Antras'})

  const record = getGroupParams(request(`${second},${first},${second}`))!

  expect(record.base).toMatchObject({
    id: 'base0001',
    name: 'Lietuva',
    svgUrl: 'https://example.com/a.svg',
    legendArea: null,
    regions: [{id: 'reg00001'}, {id: 'reg00002'}],
  })
  expect(record.maps.map(({id}) => id)).toEqual([second, first])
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
