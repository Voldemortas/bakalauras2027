import {getDatabase} from 'src/db/connection.ts'
import {hasRole} from 'src/routes/common/pageHelpers.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {rejected} from 'src/routes/map/mapChecks.ts'
import type {BunRequest} from 'src/routes/types.ts'

export async function handleBaseDefaultPut(req: Request): Promise<Response> {
  if (!(await hasRole('admin')(req))) return renderNotFound()

  const id = (req as BunRequest).params.id!
  const db = getDatabase()
  const base = db
    .query<{hasPublishedMap: number}, [string]>(
      `SELECT EXISTS (
        SELECT 1 FROM user_maps WHERE map_base = map_bases.id AND is_published
      ) AS hasPublishedMap FROM map_bases WHERE id = ?`
    )
    .get(id)
  if (!base) return renderNotFound()
  if (!base.hasPublishedMap) {
    return rejected([
      'Numatytasis gali būti tik pagrindas su paskelbtu žemėlapiu.',
    ])
  }

  db.transaction(() => {
    db.run('UPDATE map_bases SET is_default = 0 WHERE is_default')
    db.query('UPDATE map_bases SET is_default = 1 WHERE id = ?').run(id)
  })()
  return new Response(null, {status: 204})
}
