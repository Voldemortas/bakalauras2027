import {getDatabase} from 'src/db/connection.ts'
import {
  getSessionFromRequest,
  lastActivity,
  type Role,
} from 'src/routes/login/auth.ts'

export type AdminUser = {
  username: string
  role: Role
  lastSeenAt: number | null
}

export type AdminRecord = {users: AdminUser[]; currentUsername: string}

export function getAdminParams(req: Request): AdminRecord | null {
  const session = getSessionFromRequest(req)
  if (!session) return null
  const db = getDatabase()
  const users = db
    .query<Pick<AdminUser, 'username' | 'role'>, []>(
      'SELECT username, role FROM users'
    )
    .all()
    .sort((a, b) => a.username.localeCompare(b.username, 'lt'))

  const seen = lastActivity()

  return {
    currentUsername: session.username,
    users: users.map((user) => ({
      ...user,
      lastSeenAt: seen.get(user.username) ?? null,
    })),
  }
}
