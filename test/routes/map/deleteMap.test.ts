import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createMap} from 'src/routes/map/createMap.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {request, send} from 'test/routes/base/helpers.ts'
import {map} from './map.ts'
import {seedBase} from './seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
  seedBase(database.db)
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
  send('/map/:id', 'DELETE', request(username, {params: {id}}))

describe('DELETE /map/:id', () => {
  test.each(['admin', 'editor'])(
    'deletes only that map, with its legends, for %s',
    async (username) => {
      const id = createMap(map, 'editor')
      const kept = createMap(map, 'editor')

      const response = await remove(id, username)

      expect(response.status).toBe(204)
      expect(column('SELECT id AS value FROM user_maps')).toEqual([kept])
      expect(column('SELECT map AS value FROM legends')).toEqual([kept, kept])
      expect(column('SELECT legend AS value FROM region_legends')).toHaveLength(
        3
      )
      expect(column('SELECT id AS value FROM map_bases')).toEqual(['base0001'])
      expect(column('SELECT id AS value FROM regions')).toHaveLength(2)
    }
  )

  test('is not found for unknown ids', async () => {
    const id = createMap(map, 'editor')

    expect((await remove('unknown1', 'editor')).status).toBe(404)
    expect(column('SELECT id AS value FROM user_maps')).toEqual([id])
  })

  test('is not found for anyone not signed in', async () => {
    const id = createMap(map, 'editor')

    expect((await remove(id)).status).toBe(404)
    expect(column('SELECT id AS value FROM user_maps')).toEqual([id])
  })
})
