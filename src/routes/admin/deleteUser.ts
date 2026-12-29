import {getDatabase} from 'src/db/connection.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import {rejected} from 'src/routes/map/mapChecks.ts'
import type {BunRequest} from 'src/routes/types.ts'

export async function deleteUser(req: Request): Promise<Response> {
  const session = getSessionFromRequest(req)
  if (session?.role !== 'admin') return renderNotFound()

  const username = (req as BunRequest).params.username!
  if (username === session.username) {
    return rejected(['Savęs ištrinti negalima.'])
  }

  const deleted = getDatabase()
    .query('DELETE FROM users WHERE username = ? RETURNING username')
    .get(username)

  return deleted ? new Response(null, {status: 204}) : renderNotFound()
}
