import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createBase} from 'src/routes/base/createBase.ts'
import {createSession} from 'src/routes/login/auth.ts'
import {pageEntries, routes} from 'src/routes/pages.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {draft} from 'test/routes/base/draft.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
})

afterEach(async () => {
  await database.cleanup()
})

function request(username?: string) {
  const cookie = username ? `session=${createSession(username)}` : ''
  return {headers: new Map([['cookie', cookie]])} as unknown as Request
}

function get(username?: string): Promise<Response> {
  const methods = routes['/base'] as Record<
    string,
    (req: Request) => Promise<Response>
  >
  return methods.GET!(request(username))
}

async function paramsOf(response: Response) {
  const html = await response.text()
  return JSON.parse(/globalThis\.params = (.*)<\/script>/.exec(html)![1]!)
}

describe('GET /base', () => {
  test('passes every base to the page, sorted by name', async () => {
    const zemaitija = createBase({
      ...draft,
      name: 'Žemaitija',
      isPublished: false,
      regions: [{code: '1', name: 'Plungė'}],
    })
    const lietuva = createBase(draft)
    const insert = database.db.query(
      `INSERT INTO user_maps (id, name, map_base, map_photo_url, transform, alignment_points, edited_at)
       VALUES (?, 'Map', ?, 'photo.png', '{}', '[]', 0)`
    )
    insert.run('first', lietuva)
    insert.run('second', lietuva)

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
        },
        {
          id: zemaitija,
          name: 'Žemaitija',
          regionCount: 1,
          userMapCount: 0,
          isPublished: false,
        },
      ],
    })
    const html = await response.text()
    expect(html).toContain("import Page from '/client/baselist.js'")
    expect(html).toContain('<link rel="stylesheet" href="/base/base.css" />')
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
