import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {createBase58Id, insertWithId} from 'src/db/id.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'

describe('createBase58Id', () => {
  test('makes random 8 character base58 strings', () => {
    const ids = Array.from({length: 200}, createBase58Id)

    for (const id of ids) {
      expect(id).toMatch(/^[1-9A-HJ-NP-Za-km-z]{8}$/)
    }
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('insertWithId', () => {
  let database: Awaited<ReturnType<typeof useTestDatabase>>

  beforeEach(async () => {
    database = await useTestDatabase()
  })

  afterEach(async () => {
    await database.cleanup()
  })

  const insert = (name: string) => (id: string) =>
    database.db
      .query(
        "INSERT INTO map_bases (id, name, svg_url, calibration_points) VALUES (?, ?, 'u', '[]')"
      )
      .run(id, name)

  test('retries with another id when the id is taken', () => {
    const ids = ['taken', 'taken', 'free']

    expect(insertWithId(insert('a'), () => ids.shift()!)).toBe('taken')
    expect(insertWithId(insert('b'), () => ids.shift()!)).toBe('free')
  })

  test('gives up after repeated conflicts and passes other errors on', () => {
    insertWithId(insert('a'), () => 'same')

    expect(() => insertWithId(insert('b'), () => 'same')).toThrow('UNIQUE')
    let calls = 0
    expect(() =>
      insertWithId(
        () => {
          throw new Error('other')
        },
        () => String(++calls)
      )
    ).toThrow('other')
    expect(calls).toBe(1)
  })
})
