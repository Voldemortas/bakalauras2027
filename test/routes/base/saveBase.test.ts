import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createSession} from 'src/routes/login/auth.ts'
import {createBase} from 'src/routes/base/createBase.ts'
import {handleBasePost} from 'src/routes/base/saveBase.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'
import {draft} from 'test/routes/base/draft.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
})

afterEach(async () => {
  await database.cleanup()
})

const rows = (table: string) =>
  database.db.query(`SELECT * FROM ${table} ORDER BY rowid`).all()

function post(body: unknown, username?: string) {
  const cookie = username ? `session=${createSession(username)}` : ''
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return handleBasePost({
    headers: new Map([['cookie', cookie]]),
    json: async () => JSON.parse(text),
  } as unknown as Request)
}

describe('createBase', () => {
  test('saves one base and one row per region', () => {
    const id = createBase({...draft, isPublished: false})

    expect(id).toMatch(/^[1-9A-HJ-NP-Za-km-z]{8}$/)
    expect(rows('map_bases')).toEqual([
      {
        id,
        name: 'Lietuva',
        svg_url: draft.svgUrl,
        calibration_points: JSON.stringify(draft.points),
        is_published: 0,
        is_default: 0,
        legend_area: null,
        special_characters: '',
      },
    ])
    expect(rows('regions')).toEqual(
      draft.regions.map(({code, name}) => ({
        id: expect.stringMatching(/^[1-9A-HJ-NP-Za-km-z]{8}$/),
        name,
        code,
        map_base: id,
      }))
    )
  })

  test('saves the legend area and special characters', () => {
    const legendArea = [
      {x: 1, y: 2},
      {x: 3, y: 4},
    ]

    createBase({...draft, legendArea, specialCharacters: '◌̀ æ'})

    expect(rows('map_bases')).toEqual([
      expect.objectContaining({
        legend_area: JSON.stringify(legendArea),
        special_characters: '◌̀ æ',
      }),
    ])
  })

  test('retries when a generated id is taken', () => {
    const ids = ['base', 'r1', 'r2', 'base', 'other', 'r1', 'r3', 'r4']
    const next = () => ids.shift()!
    createBase(draft, next)

    expect(createBase(draft, next)).toBe('other')
    expect(rows('regions').map((row) => (row as {id: string}).id)).toEqual([
      'r1',
      'r2',
      'r3',
      'r4',
    ])
  })

  test('saves nothing when a region cannot be saved', () => {
    let calls = 0
    const next = () => {
      if (++calls === 3) throw new Error('broken')
      return `id${calls}`
    }

    expect(() => createBase(draft, next)).toThrow('broken')
    expect(rows('map_bases')).toEqual([])
    expect(rows('regions')).toEqual([])
  })
})

describe('handleBasePost', () => {
  test('creates the base and returns its id', async () => {
    const response = await post(draft, 'admin')

    expect(response.status).toBe(201)
    const {id} = (await response.json()) as {id: string}
    expect(rows('map_bases')).toEqual([expect.objectContaining({id})])
  })

  test('is not found for anyone but an admin', async () => {
    for (const username of [undefined, 'editor']) {
      expect((await post(draft, username)).status).toBe(404)
    }
    expect(rows('map_bases')).toEqual([])
  })

  test('rejects unreadable and incomplete data without saving', async () => {
    for (const body of ['{', {name: 'x'}]) {
      const response = await post(body, 'admin')
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({errors: ['Neteisingi duomenys.']})
    }
    const response = await post({...draft, name: '  '}, 'admin')
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({errors: ['Įrašyk pavadinimą.']})
    expect(rows('map_bases')).toEqual([])
  })
})
