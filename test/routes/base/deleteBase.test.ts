import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createBase} from 'src/routes/base/createBase.ts'
import {createSession} from 'src/routes/login/auth.ts'
import {routes} from 'src/routes/pages.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {draft} from 'test/routes/base/draft.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
})

afterEach(async () => {
  await database.cleanup()
})

const column = (sql: string) =>
  database.db
    .query<{value: string}, []>(sql)
    .all()
    .map(({value}) => value)

function remove(id: string, username?: string): Promise<Response> {
  const cookie = username ? `session=${createSession(username)}` : ''
  const request = {headers: new Map([['cookie', cookie]]), params: {id}}
  const methods = routes['/base/:id'] as Record<
    string,
    (req: unknown) => Promise<Response>
  >
  return methods.DELETE!(request)
}

function addUserMap(id: string, baseId: string) {
  database.db
    .query(
      `INSERT INTO user_maps (id, name, map_base, map_photo_url, transform, alignment_points, edited_at)
       VALUES (?, 'Map', ?, 'photo.png', '{}', '[]', 0)`
    )
    .run(id, baseId)
}

describe('DELETE /base/:id', () => {
  test('deletes only that base, with its regions and user maps', async () => {
    const id = createBase(draft)
    const kept = createBase(draft)
    addUserMap('doomed', id)
    addUserMap('spared', kept)

    const response = await remove(id, 'admin')

    expect(response.status).toBe(204)
    expect(column('SELECT id AS value FROM map_bases')).toEqual([kept])
    expect(column('SELECT map_base AS value FROM regions')).toEqual([
      kept,
      kept,
    ])
    expect(column('SELECT id AS value FROM user_maps')).toEqual(['spared'])
  })

  test('is not found for unknown ids', async () => {
    const id = createBase(draft)

    expect((await remove('unknown1', 'admin')).status).toBe(404)
    expect(column('SELECT id AS value FROM map_bases')).toEqual([id])
  })

  test('is not found for anyone but an admin', async () => {
    const id = createBase(draft)

    for (const username of [undefined, 'editor']) {
      expect((await remove(id, username)).status).toBe(404)
    }
    expect(column('SELECT id AS value FROM map_bases')).toEqual([id])
  })
})
