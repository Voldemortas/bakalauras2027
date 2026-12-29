import {getDatabase} from 'src/db/connection.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import {rejected} from 'src/routes/map/mapChecks.ts'

export async function handleInfoPut(req: Request): Promise<Response> {
  const session = getSessionFromRequest(req)
  if (!session) return renderNotFound()

  const body = (await req.json().catch(() => null)) as {
    disclosedInfo?: unknown
  } | null
  const info = body?.disclosedInfo
  if (typeof info !== 'string') return rejected(['Neteisingi duomenys.'])

  getDatabase()
    .query('UPDATE users SET disclosed_info = ? WHERE username = ?')
    .run(info.trim() || null, session.username)
  return new Response(null, {status: 204})
}
