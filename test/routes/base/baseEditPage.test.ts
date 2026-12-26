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

function request(params: Record<string, string>, username?: string) {
  const cookie = username ? `session=${createSession(username)}` : ''
  return {
    headers: new Map([['cookie', cookie]]),
    params,
  } as unknown as Request
}

function get(id: string, username?: string): Promise<Response> {
  const methods = routes['/base/:id/edit'] as Record<
    string,
    (req: Request) => Promise<Response>
  >
  return methods.GET!(request({id}, username))
}

async function paramsOf(response: Response) {
  const html = await response.text()
  return JSON.parse(/globalThis\.params = (.*)<\/script>/.exec(html)![1]!)
}

describe('GET /base/:id/edit', () => {
  test('passes the saved base to the page', async () => {
    const id = createBase(draft)
    createBase({...draft, name: 'Latvija'})
    database.db
      .query(
        `INSERT INTO user_maps (id, name, map_base, map_photo_url, transform, alignment_points, edited_at)
         VALUES ('map', 'Map', ?, 'photo.png', '{}', '[]', 0)`
      )
      .run(id)

    const response = await get(id, 'admin')

    expect(response.status).toBe(200)
    expect(await paramsOf(response.clone())).toEqual({
      id,
      base: draft,
      userMapCount: 1,
    })
    const html = await response.text()
    expect(html).toContain("import Page from '/client/baseedit.js'")
    expect(html).toContain('<link rel="stylesheet" href="/base/base.css" />')
  })

  test('is not found for unknown ids and other users', async () => {
    const id = createBase(draft)

    expect((await get('unknown1', 'admin')).status).toBe(404)
    expect((await get(id, 'editor')).status).toBe(404)
    expect((await get(id)).status).toBe(404)
  })

  test('lets admins load the client script, which has no base id', async () => {
    const page = pageEntries.find((entry) => entry.jsPathname === 'baseedit')!

    expect(await page.guard(request({file: 'baseedit.js'}, 'admin'))).toBe(true)
    expect(await page.guard(request({file: 'baseedit.js'}, 'editor'))).toBe(
      false
    )
  })
})
