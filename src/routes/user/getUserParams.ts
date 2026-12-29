import {getDatabase} from 'src/db/connection.ts'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'

export type UserRecord = {username: string; disclosedInfo: string}

export function getUserParams(req: Request): UserRecord | null {
  const session = getSessionFromRequest(req)
  if (!session) return null
  return getDatabase()
    .query<UserRecord, [string]>(
      `SELECT username, coalesce(disclosed_info, '') AS disclosedInfo
      FROM users WHERE username = ?`
    )
    .get(session.username)
}
