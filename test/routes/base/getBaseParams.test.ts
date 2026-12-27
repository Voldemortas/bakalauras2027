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

const preview = (id: string, username?: string) =>
  send('/base/:id', 'GET', request(username, {params: {id}}))
const edit = (id: string, username?: string) =>
  send('/base/:id/edit', 'GET', request(username, {params: {id}}))
const script = (file: string, username: string) =>
  request(username, {params: {file}})

describe('GET /base/:id', () => {
  test('passes the saved base to the page', async () => {
    const id = createBase(draft)

    const response = await preview(id, 'admin')

    expect(response.status).toBe(200)
    expect(await paramsOf(response.clone())).toEqual({
      id,
      base: draft,
      userMapCount: 0,
    })
    const html = await response.text()
    expect(html).toContain("import Page from '/client/basepreview.js'")
    expect(html).toContain('<link rel="stylesheet" href="/base/base.css" />')
    expect(html).toContain('<link rel="stylesheet" href="/common/zoom.css" />')
  })

  test('is not found for unknown ids and other users', async () => {
    const id = createBase(draft)

    expect((await preview('unknown1', 'admin')).status).toBe(404)
    expect((await preview(id, 'editor')).status).toBe(404)
    expect((await preview(id)).status).toBe(404)
  })

  test('lets admins load the client script, which has no base id', async () => {
    const page = pageEntries.find(
      (entry) => entry.jsPathname === 'basepreview'
    )!

    expect(await page.guard(script('basepreview.js', 'admin'))).toBe(true)
    expect(await page.guard(script('basepreview.js', 'editor'))).toBe(false)
  })
})

describe('GET /base/:id/edit', () => {
  test('passes the saved base to the page', async () => {
    const id = createBase(draft)
    createBase({...draft, name: 'Latvija'})
    addUserMap(database.db, 'map', id)

    const response = await edit(id, 'admin')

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

    expect((await edit('unknown1', 'admin')).status).toBe(404)
    expect((await edit(id, 'editor')).status).toBe(404)
    expect((await edit(id)).status).toBe(404)
  })

  test('lets admins load the client script, which has no base id', async () => {
    const page = pageEntries.find((entry) => entry.jsPathname === 'baseedit')!

    expect(await page.guard(script('baseedit.js', 'admin'))).toBe(true)
    expect(await page.guard(script('baseedit.js', 'editor'))).toBe(false)
  })
})
