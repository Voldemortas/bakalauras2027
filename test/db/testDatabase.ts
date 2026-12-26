import {setDatabase} from 'src/db/connection.ts'
import {openDatabase} from 'src/db/database.ts'

export async function useTestDatabase() {
  const dir = (await Bun.$`mktemp -d`.text()).trim()
  const path = `${dir}/database.db`
  const db = await openDatabase(path)
  const insert = db.query(
    'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)'
  )
  insert.run('admin', await Bun.password.hash('admin', 'argon2id'), 'admin')
  insert.run('editor', await Bun.password.hash('pass', 'argon2id'), 'editor')
  setDatabase(db)

  return {
    db,
    path,
    async cleanup() {
      db.close()
      await Bun.$`rm -rf ${dir}`
    },
  }
}
