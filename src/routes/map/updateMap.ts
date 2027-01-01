import {getDatabase} from 'src/db/connection.ts'
import {createBase58Id} from 'src/db/id.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {insertLegends} from './insertLegends.ts'
import {insertTags} from './insertTags.ts'
import {foreignRegionProblem, rejected} from './mapChecks.ts'
import {mapProblems, parseMapPayload, type MapPayload} from './mapDraft.ts'

export function updateMap(
  id: string,
  map: MapPayload,
  generateId = createBase58Id
) {
  const db = getDatabase()
  db.transaction(() => {
    db.query(
      `UPDATE user_maps SET name = ?, map_photo_url = ?, transform = ?, alignment_points = ?,
        legend_area = ?, edited_at = ?, is_published = ?, show_no_data = ?,
        map_code = ?, source = ?
      WHERE id = ?`
    ).run(
      map.name,
      map.photoUrl,
      JSON.stringify(map.transform),
      JSON.stringify(map.alignmentPoints),
      map.legendArea && JSON.stringify(map.legendArea),
      Date.now(),
      Number(map.isPublished),
      Number(map.showNoData),
      map.mapCode || null,
      map.source,
      id
    )
    db.query('DELETE FROM map_tags WHERE map = ?').run(id)
    insertTags(id, map.tags)
    db.query('DELETE FROM legends WHERE map = ?').run(id)
    insertLegends(id, map.legends, generateId)
  })()
}

export async function handleMapPut(req: Request): Promise<Response> {
  if (!getSessionFromRequest(req)) return renderNotFound()

  const id = (req as BunRequest).params.id!
  const saved = getDatabase()
    .query<{map_base: string}, [string]>(
      'SELECT map_base FROM user_maps WHERE id = ?'
    )
    .get(id)
  if (!saved) return renderNotFound()

  const map = parseMapPayload(await req.json().catch(() => null))
  if (!map) return rejected(['Neteisingi duomenys.'])

  const problems = mapProblems(map)
  if (problems.length) return rejected(problems)
  if (map.baseId !== saved.map_base) {
    return rejected(['Pagrindo keisti negalima.'])
  }

  const foreign = foreignRegionProblem(map)
  if (foreign) return rejected([foreign])

  updateMap(id, map)
  return new Response(null, {status: 204})
}
