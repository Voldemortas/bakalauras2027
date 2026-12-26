import {getDatabase} from 'src/db/connection.ts'
import type {BunRequest} from 'src/routes/types.ts'
import type {SavedBase} from './useBaseUpload.tsx'

type BaseRow = {
  name: string
  svg_url: string
  calibration_points: string
  is_published: number
  user_map_count: number
}

export function baseEditParams(req: Request): SavedBase | null {
  const db = getDatabase()
  const id = (req as BunRequest).params.id!
  const row = db
    .query<BaseRow, [string]>(
      `SELECT name, svg_url, calibration_points, is_published,
        (SELECT COUNT(*) FROM user_maps WHERE map_base = map_bases.id) AS user_map_count
      FROM map_bases WHERE id = ?`
    )
    .get(id)
  if (!row) return null

  const regions = db
    .query<{code: string; name: string}, [string]>(
      'SELECT code, name FROM regions WHERE map_base = ? ORDER BY rowid'
    )
    .all(id)

  return {
    id,
    userMapCount: row.user_map_count,
    base: {
      name: row.name,
      svgUrl: row.svg_url,
      isPublished: Boolean(row.is_published),
      regions,
      points: JSON.parse(row.calibration_points),
    },
  }
}
