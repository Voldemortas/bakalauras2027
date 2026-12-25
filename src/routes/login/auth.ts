export const SESSION_COOKIE = 'session'

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax`
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Max-Age=0; HttpOnly; Path=/; SameSite=Lax`
}

type Role = 'admin' | 'editor'
type User = {name: string; passwordHash: string; role: Role}
type Session = {
  tokenHash: string
  username: string
  expiresAt: number
  createdAt: number
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

export const USERS: User[] = [
  {
    name: 'admin',
    passwordHash:
      // admin
      '$argon2id$v=19$m=65536,t=2,p=1$220ATEf9iGRzyV2+HFazWNJluQt5OXw/S5NzxUpRn+o$8E67DVdosYnu7TBnI8oGf+EiXFSkExa+OoBC0pHHOJQ',
    role: 'admin',
  },
  {
    name: 'editor',
    passwordHash:
      // pass
      '$argon2id$v=19$m=65536,t=2,p=1$KexmljgO5M7YZBN4BVbKUVdzn5UwCaVo6wqRomnuP+Q$3+HuiLbFHAsMiE42AQgKXJW/QkfdBxgvg2pci5lGH+8',
    role: 'editor',
  },
]

const sessions = new Map<string, Session>()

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

export function createSession(username: string): string {
  const token = crypto.randomUUID()
  const tokenHash = hashToken(token)
  sessions.set(tokenHash, {
    tokenHash,
    username,
    createdAt: Date.now(),
    expiresAt: Date.now() + WEEK_MS,
  })
  return token
}

export function validateSession(
  token: string
): {username: string; role: Role} | null {
  const tokenHash = hashToken(token)
  const session = sessions.get(tokenHash)
  if (!session) return null
  if (session.expiresAt <= Date.now()) {
    sessions.delete(tokenHash)
    return null
  }
  const user = USERS.find((u) => u.name === session.username)
  if (!user) return null
  return {username: user.name, role: user.role}
}

export function removeSession(token: string): void {
  sessions.delete(hashToken(token))
}

export function extendSession(token: string): boolean {
  const tokenHash = hashToken(token)
  const session = sessions.get(tokenHash)
  if (!session) return false
  if (session.expiresAt <= Date.now()) {
    sessions.delete(tokenHash)
    return false
  }
  session.expiresAt = Date.now() + WEEK_MS
  return true
}

export function getSessionToken(req: Request): string | undefined {
  return parseCookies(req)[SESSION_COOKIE]
}

export function getSessionFromRequest(req: Request) {
  const token = getSessionToken(req)
  if (!token) return null
  return validateSession(token)
}
