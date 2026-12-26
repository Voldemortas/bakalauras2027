import {Database} from 'bun:sqlite'
import {describe, expect, test} from 'bun:test'
import {getDatabase, setDatabase} from 'src/db/connection.ts'

const query = (db: Database) => () => db.run('SELECT 1')

describe('database connection', () => {
  test('closes the previous database when another is set', () => {
    const previous = new Database(':memory:')
    const next = new Database(':memory:')

    setDatabase(previous)
    setDatabase(next)

    expect(getDatabase()).toBe(next)
    expect(query(previous)).toThrow()
    expect(query(next)).not.toThrow()
  })

  test('keeps the database open when it is set again', () => {
    const db = new Database(':memory:')

    setDatabase(db)
    setDatabase(db)

    expect(query(db)).not.toThrow()
  })

  test('closes the database set before a hot reload', async () => {
    const previous = new Database(':memory:')
    setDatabase(previous)
    const specifier = 'src/db/connection.ts?reloaded'
    const reloaded: typeof import('src/db/connection.ts') = await import(
      specifier
    )

    reloaded.setDatabase(new Database(':memory:'))

    expect(query(previous)).toThrow()
  })
})
