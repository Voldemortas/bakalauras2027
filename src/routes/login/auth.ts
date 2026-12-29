import {getDatabase} from 'src/db/connection.ts'

export const SESSION_COOKIE = 'session'

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax`
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Max-Age=0; HttpOnly; Path=/; SameSite=Lax`
}

export type Role = 'admin' | 'editor'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const SEEN_PRECISION_MS = 60 * 1000

function hashToken(token: string): string {
  return new Bun.CryptoHasher('sha256').update(token).digest('hex')
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.get('cookie')
  if (!header) return {}
  const out: Record<string, string> = {}
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=')
    if (!name) continue
    out[name] = decodeURIComponent(rest.join('='))
  }
  return out
}

export function findUser(username: string) {
  return getDatabase()
    .query<{username: string; passwordHash: string}, [string]>(
      'SELECT username, password_hash AS passwordHash FROM users WHERE username = ?'
    )
    .get(username)
}

export function removeExpiredSessions(): void {
  getDatabase()
    .query('DELETE FROM sessions WHERE expires_at <= ?')
    .run(Date.now())
}

export function createSession(username: string): string {
  removeExpiredSessions()
  const token = crypto.randomUUID()
  getDatabase()
    .query(
      'INSERT INTO sessions (token_hash, username, expires_at) VALUES (?, ?, ?)'
    )
    .run(hashToken(token), username, Date.now() + WEEK_MS)
  return token
}

export function validateSession(
  token: string
): {username: string; role: Role} | null {
  const db = getDatabase()
  const tokenHash = hashToken(token)
  const now = Date.now()
  const found = db
    .query<{username: string; role: Role; expiresAt: number}, [string, number]>(
      'SELECT username, role, expires_at AS expiresAt FROM sessions JOIN users USING (username) WHERE token_hash = ? AND expires_at > ?'
    )
    .get(tokenHash, now)
  if (!found) return null

  const {expiresAt, ...session} = found
  if (expiresAt <= now + WEEK_MS - SEEN_PRECISION_MS) {
    db.query('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').run(
      now + WEEK_MS,
      tokenHash
    )
  }
  return session
}

export function lastActivity(): Map<string, number> {
  const rows = getDatabase()
    .query<{username: string; expiresAt: number}, []>(
      'SELECT username, max(expires_at) AS expiresAt FROM sessions GROUP BY username'
    )
    .all()
  return new Map(
    rows.map(({username, expiresAt}) => [username, expiresAt - WEEK_MS])
  )
}

export function removeSession(token: string): void {
  getDatabase()
    .query('DELETE FROM sessions WHERE token_hash = ?')
    .run(hashToken(token))
}

export function removeOtherSessions(username: string, token: string): void {
  getDatabase()
    .query('DELETE FROM sessions WHERE username = ? AND token_hash <> ?')
    .run(username, hashToken(token))
}

export function extendSession(token: string): boolean {
  removeExpiredSessions()
  const {changes} = getDatabase()
    .query('UPDATE sessions SET expires_at = ? WHERE token_hash = ?')
    .run(Date.now() + WEEK_MS, hashToken(token))
  return changes > 0
}

export function getSessionToken(req: Request): string | undefined {
  return parseCookies(req)[SESSION_COOKIE]
}

export function getSessionFromRequest(req: Request) {
  const token = getSessionToken(req)
  if (!token) return null
  return validateSession(token)
}
