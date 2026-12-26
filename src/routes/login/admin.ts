import type {Database} from 'bun:sqlite'

type AdminEnv = Record<string, string | undefined>

export async function ensureAdmin(db: Database, env: AdminEnv) {
  if (db.query("SELECT 1 FROM users WHERE role = 'admin'").get()) return

  const {ADMIN_USERNAME: username, ADMIN_PASSWORD: password} = env
  if (!username || !password) {
    throw new Error(
      'No admin user exists: set ADMIN_USERNAME and ADMIN_PASSWORD in .env'
    )
  }
  if (db.query('SELECT 1 FROM users WHERE username = ?').get(username)) {
    throw new Error(
      `ADMIN_USERNAME "${username}" is already taken by a non-admin user: change it in .env`
    )
  }

  const passwordHash = await Bun.password.hash(password, 'argon2id')
  db.query(
    "INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')"
  ).run(username, passwordHash)
}
