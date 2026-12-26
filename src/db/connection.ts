import type {Database} from 'bun:sqlite'

const store = globalThis as typeof globalThis & {database?: Database}

export function setDatabase(next: Database) {
  if (store.database !== next) store.database?.close()
  store.database = next
}

export function getDatabase(): Database {
  if (!store.database) throw new Error('Database is not open')
  return store.database
}
