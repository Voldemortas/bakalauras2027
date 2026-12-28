import {getDatabase} from 'src/db/connection.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import type {BunRequest} from 'src/routes/types.ts'

export async function handleMapDelete(req: Request): Promise<Response> {
  if (!getSessionFromRequest(req)) return renderNotFound()

  const deleted = getDatabase()
    .query('DELETE FROM user_maps WHERE id = ? RETURNING id')
    .get((req as BunRequest).params.id!)

  return deleted ? new Response(null, {status: 204}) : renderNotFound()
}
