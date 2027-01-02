import {getDatabase} from 'src/db/connection.ts'
import {hasRole} from 'src/routes/common/pageHelpers.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import type {BunRequest} from 'src/routes/types.ts'
import {rejected} from './mapChecks.ts'

export async function handleMapDefaultPut(req: Request): Promise<Response> {
  if (!(await hasRole('admin')(req))) return renderNotFound()

  const id = (req as BunRequest).params.id!
  const db = getDatabase()
  const map = db
    .query<{map_base: string; is_published: number}, [string]>(
      'SELECT map_base, is_published FROM user_maps WHERE id = ?'
    )
    .get(id)
  if (!map) return renderNotFound()
  if (!map.is_published) {
    return rejected(['Numatytasis gali būti tik paskelbtas žemėlapis.'])
  }

  db.transaction(() => {
    db.query(
      'UPDATE user_maps SET is_default = 0 WHERE map_base = ? AND is_default'
    ).run(map.map_base)
    db.query('UPDATE user_maps SET is_default = 1 WHERE id = ?').run(id)
  })()
  return new Response(null, {status: 204})
}
