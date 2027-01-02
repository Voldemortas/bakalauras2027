import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {pageEntries} from 'src/routes/pages.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {paramsOf, request, send} from 'test/routes/base/helpers.ts'
import {seedBase} from './seedBase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
})

afterEach(async () => {
  await database.cleanup()
})

const get = (username?: string) => send('/map/list', 'GET', request(username))

const addMap = (
  id: string,
  name: string,
  createdBy: string | null,
  isPublished: boolean
) =>
  database.db
    .query(
      `INSERT INTO user_maps (id, name, map_base, map_photo_url, transform, alignment_points,
        created_by, edited_at, is_published)
      VALUES (?, ?, 'base0001', 'https://example.com/a.png', '{}', '[]', ?, 1000, ?)`
    )
    .run(id, name, createdBy, Number(isPublished))

describe('GET /map/list', () => {
  test('passes every map of every user to the page, sorted by name', async () => {
    seedBase(database.db)
    addMap('map00002', 'Žodžiai', null, false)
    addMap('map00001', 'Tarmės', 'admin', true)

    const response = await get('editor')

    expect(response.status).toBe(200)
    expect(await paramsOf(response.clone())).toEqual({
      canSetDefault: false,
      maps: [
        {
          id: 'map00001',
          name: 'Tarmės',
          baseId: 'base0001',
          baseName: 'Lietuva',
          isDefault: false,
          createdBy: 'admin',
          editedAt: 1000,
          isPublished: true,
        },
        {
          id: 'map00002',
          name: 'Žodžiai',
          baseId: 'base0001',
          baseName: 'Lietuva',
          isDefault: false,
          createdBy: null,
          editedAt: 1000,
          isPublished: false,
        },
      ],
    })
    const html = await response.text()
    expect(html).toContain("import Page from '/client/maplist.js'")
    expect(html).toContain('<link rel="stylesheet" href="/common/list.css" />')
  })

  test('passes an empty list when there are no maps', async () => {
    expect(await paramsOf(await get('admin'))).toEqual({
      maps: [],
      canSetDefault: true,
    })
  })

  test('is not found for signed out visitors, as is its script', async () => {
    const page = pageEntries.find((entry) => entry.jsPathname === 'maplist')!

    expect((await get()).status).toBe(404)
    expect(await page.guard(request())).toBe(false)
    for (const username of ['admin', 'editor']) {
      expect(await page.guard(request(username))).toBe(true)
    }
  })
})
