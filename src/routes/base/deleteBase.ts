import {getDatabase} from 'src/db/connection.ts'
import {hasRole} from 'src/routes/common/pageHelpers.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import type {BunRequest} from 'src/routes/types.ts'

export async function handleBaseDelete(req: Request): Promise<Response> {
  if (!(await hasRole('admin')(req))) return renderNotFound()

  const deleted = getDatabase()
    .query('DELETE FROM map_bases WHERE id = ? RETURNING id')
    .get((req as BunRequest).params.id!)

  return deleted ? new Response(null, {status: 204}) : renderNotFound()
}
