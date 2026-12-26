import {SQLiteError} from 'bun:sqlite'

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const ID_LENGTH = 8
const MAX_ATTEMPTS = 10
const UNBIASED_LIMIT = 256 - (256 % ALPHABET.length)

export function createBase58Id(): string {
  let id = ''
  while (id.length < ID_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(ID_LENGTH))) {
      if (byte < UNBIASED_LIMIT && id.length < ID_LENGTH) {
        id += ALPHABET[byte % ALPHABET.length]
      }
    }
  }
  return id
}

export function insertWithId(
  insert: (id: string) => void,
  generate = createBase58Id
): string {
  for (let attempt = 1; ; attempt++) {
    const id = generate()
    try {
      insert(id)
      return id
    } catch (error) {
      const isTaken =
        error instanceof SQLiteError &&
        error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY'
      if (!isTaken || attempt === MAX_ATTEMPTS) throw error
    }
  }
}
