import {getDatabase} from 'src/db/connection.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {
  findUser,
  getSessionFromRequest,
  getSessionToken,
  removeOtherSessions,
} from 'src/routes/login/auth.ts'
import {rejected} from 'src/routes/map/mapChecks.ts'
import {passwordProblem} from './userChecks.ts'

export async function handlePasswordPut(req: Request): Promise<Response> {
  const session = getSessionFromRequest(req)
  if (!session) return renderNotFound()

  const body = (await req.json().catch(() => null)) as {
    currentPassword?: unknown
    newPassword?: unknown
  } | null
  const {currentPassword, newPassword} = body ?? {}
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    return rejected(['Neteisingi duomenys.'])
  }

  const problem = passwordProblem(newPassword)
  if (problem) return rejected([problem])

  const {passwordHash} = findUser(session.username)!
  if (!(await Bun.password.verify(currentPassword, passwordHash))) {
    return rejected(['Dabartinis slaptažodis neteisingas.'])
  }

  const newHash = await Bun.password.hash(newPassword, 'argon2id')
  const db = getDatabase()
  db.transaction(() => {
    db.query('UPDATE users SET password_hash = ? WHERE username = ?').run(
      newHash,
      session.username
    )
    removeOtherSessions(session.username, getSessionToken(req)!)
  })()
  return new Response(null, {status: 204})
}
