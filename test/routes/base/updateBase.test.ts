import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import type {BaseDraft} from 'src/routes/base/baseDraft.ts'
import {createBase} from 'src/routes/base/createBase.ts'
import {createSession} from 'src/routes/login/auth.ts'
import {routes} from 'src/routes/pages.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {draft} from 'test/routes/base/draft.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>
let id: string

beforeEach(async () => {
  database = await useTestDatabase()
  id = createBase(draft)
  createBase(draft)
})

afterEach(async () => {
  await database.cleanup()
})

const rows = (table: string) =>
  database.db.query(`SELECT * FROM ${table} ORDER BY rowid`).all()
const snapshot = () => [rows('map_bases'), rows('regions')]

function put(baseId: string, body: unknown, username?: string) {
  const cookie = username ? `session=${createSession(username)}` : ''
  const request = {
    headers: new Map([['cookie', cookie]]),
    params: {id: baseId},
    json: async () => (typeof body === 'string' ? JSON.parse(body) : body),
  }
  const methods = routes['/base/:id'] as Record<
    string,
    (req: unknown) => Promise<Response>
  >
  return methods.PUT!(request)
}

const changed: BaseDraft = {
  ...draft,
  name: 'Latvija',
  isPublished: false,
  regions: [
    {code: '2', name: 'Preila'},
    {code: '1', name: 'Nida'},
  ],
  points: [...draft.points, {label: 'D', x: 7, y: 8}],
}

describe('PUT /base/:id', () => {
  test('updates that base and its region names, keeping their ids', async () => {
    const [bases, regions] = snapshot()

    expect((await put(id, changed, 'admin')).status).toBe(204)

    expect(rows('map_bases')).toEqual([
      {
        ...(bases![0] as object),
        name: 'Latvija',
        calibration_points: JSON.stringify(changed.points),
        is_published: 0,
      },
      bases![1],
    ])
    expect(rows('regions')).toEqual([
      regions![0],
      {...(regions![1] as object), name: 'Preila'},
      regions![2],
      regions![3],
    ])
  })

  test.each([
    ['the svg url', {svgUrl: 'https://example.com/b.svg'}],
    ['a region code', {regions: [draft.regions[0]!, {code: '3', name: 'x'}]}],
    ['the number of regions', {regions: [draft.regions[0]!]}],
    ['a repeated code', {regions: [draft.regions[0]!, draft.regions[0]!]}],
  ])('refuses to change %s', async (_, change) => {
    const before = snapshot()

    const response = await put(id, {...changed, ...change}, 'admin')

    expect(response.status).toBe(400)
    expect(snapshot()).toEqual(before)
  })

  test('rejects unreadable and incomplete data without saving', async () => {
    const before = snapshot()

    for (const body of ['{', {name: 'x'}]) {
      expect((await put(id, body, 'admin')).status).toBe(400)
    }
    const response = await put(id, {...changed, name: ' '}, 'admin')

    expect(await response.json()).toEqual({errors: ['Įrašyk pavadinimą.']})
    expect(snapshot()).toEqual(before)
  })

  test('is not found for unknown ids and other users', async () => {
    const before = snapshot()

    expect((await put('unknown1', changed, 'admin')).status).toBe(404)
    for (const username of [undefined, 'editor']) {
      expect((await put(id, changed, username)).status).toBe(404)
    }
    expect(snapshot()).toEqual(before)
  })
})
