import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createBase} from 'src/routes/base/createBase.ts'
import {pageEntries} from 'src/routes/pages.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {draft} from 'test/routes/base/draft.ts'
import {addUserMap, paramsOf, request, send} from 'test/routes/base/helpers.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
})

afterEach(async () => {
  await database.cleanup()
})

const get = (username?: string) => send('/base/list', 'GET', request(username))

describe('GET /base/list', () => {
  test('passes every base to the page, sorted by name', async () => {
    const zemaitija = createBase({
      ...draft,
      name: 'Žemaitija',
      isPublished: false,
      regions: [{code: '1', name: 'Plungė'}],
    })
    const lietuva = createBase(draft)
    addUserMap(database.db, 'first', lietuva)
    addUserMap(database.db, 'second', lietuva)
    database.db.run('UPDATE map_bases SET is_default = 1 WHERE id = ?', [
      lietuva,
    ])

    const response = await get('admin')

    expect(response.status).toBe(200)
    expect(await paramsOf(response.clone())).toEqual({
      bases: [
        {
          id: lietuva,
          name: 'Lietuva',
          regionCount: 2,
          userMapCount: 2,
          isPublished: true,
          isDefault: true,
          hasPublishedMap: true,
        },
        {
          id: zemaitija,
          name: 'Žemaitija',
          regionCount: 1,
          userMapCount: 0,
          isPublished: false,
          isDefault: false,
          hasPublishedMap: false,
        },
      ],
    })
    const html = await response.text()
    expect(html).toContain("import Page from '/client/baselist.js'")
    expect(html).toContain('<link rel="stylesheet" href="/common/list.css" />')
  })

  test('passes an empty list when there are no bases', async () => {
    expect(await paramsOf(await get('admin'))).toEqual({bases: []})
  })

  test('is not found for anyone but an admin, as is its script', async () => {
    const page = pageEntries.find((entry) => entry.jsPathname === 'baselist')!

    for (const username of [undefined, 'editor']) {
      expect((await get(username)).status).toBe(404)
      expect(await page.guard(request(username))).toBe(false)
    }
    expect(await page.guard(request('admin'))).toBe(true)
  })
})
