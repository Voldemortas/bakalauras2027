import {afterEach, beforeEach, expect, mock, test} from 'bun:test'
import {createMap} from 'src/routes/map/createMap.ts'
import {getMapPreviewParams} from 'src/routes/map/getMapPreviewParams.ts'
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
  getMapPreviewParams({
    params: {id},
    headers: new Headers(session ? {cookie: `session=${session}`} : {}),
  } as unknown as Request)

test('is null for an unknown map', () => {
  expect(params('nope', 'boss')).toBeNull()
})

test('shows a published map to anyone with its author and no editing', () => {
  const id = createMap(map, 'rasa')

  expect(params(id)).toMatchObject({
    id,
    map: {name: 'Tarmės'},
    base: {id: 'base0001'},
    editedAt: expect.any(Number),
    author: 'Rasa Rasaitė, VU',
    canEdit: false,
  })
})

test.each(['writer', 'boss'])('lets %s edit', (session) => {
  const id = createMap(map, 'rasa')

  expect(params(id, session)).toMatchObject({
    author: 'Rasa Rasaitė, VU',
    canEdit: true,
  })
})

test('hides an unpublished map from those not signed in', () => {
  const id = createMap({...map, isPublished: false}, 'rasa')

  expect(params(id)).toBeNull()
  expect(params(id, 'unknown')).toBeNull()
  expect(params(id, 'writer')).toMatchObject({map: {isPublished: false}})
})

test('never sends the tags of other maps', () => {
  createMap({...map, isPublished: false, tags: ['slapta']}, 'rasa')
  const id = createMap(map, 'rasa')

  expect(JSON.stringify(params(id))).not.toContain('slapta')
})

test.each([undefined, 'writer'])(
  'sends the sources but not the code or tags to %s',
  (session) => {
    const id = createMap(
      {...map, mapCode: 'K-1', source: 'Atlasas', tags: ['vidinė']},
      'rasa'
    )

    const sent = params(id, session)!.map

    expect(sent).toHaveProperty('source', 'Atlasas')
    for (const field of ['mapCode', 'tags']) {
      expect(sent).not.toHaveProperty(field)
    }
  }
)

test('never sends the username of the author', () => {
  const id = createMap(map, 'rasa')

  for (const session of [undefined, 'boss']) {
    expect(JSON.stringify(params(id, session))).not.toContain('"rasa"')
  }
})

test('has no author without disclosed info', () => {
  const id = createMap(map, 'rasa')
  database.db.query('UPDATE users SET disclosed_info = NULL').run()

  expect(params(id)).toMatchObject({author: null})
  database.db.query('DELETE FROM users').run()

  expect(params(id)).toMatchObject({author: null})
})
