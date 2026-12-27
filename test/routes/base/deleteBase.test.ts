import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createBase} from 'src/routes/base/createBase.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {draft} from 'test/routes/base/draft.ts'
import {addUserMap, request, send} from 'test/routes/base/helpers.ts'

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

const remove = (id: string, username?: string) =>
  send('/base/:id', 'DELETE', request(username, {params: {id}}))

describe('DELETE /base/:id', () => {
  test('deletes only that base, with its regions and user maps', async () => {
    const id = createBase(draft)
    const kept = createBase(draft)
    addUserMap(database.db, 'doomed', id)
    addUserMap(database.db, 'spared', kept)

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
