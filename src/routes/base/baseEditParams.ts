import {getDatabase} from 'src/db/connection.ts'
import type {BunRequest} from 'src/routes/types.ts'
import type {SavedBase} from './useBaseUpload.tsx'

type BaseRow = {name: string; svg_url: string; calibration_points: string}

export function baseEditParams(req: Request): {base: SavedBase} | null {
  const db = getDatabase()
  const id = (req as BunRequest).params.id!
  const row = db
    .query<BaseRow, [string]>(
      'SELECT name, svg_url, calibration_points FROM map_bases WHERE id = ?'
    )
    .get(id)
  if (!row) return null

  const regions = db
    .query<{code: string; name: string}, [string]>(
      'SELECT code, name FROM regions WHERE map_base = ? ORDER BY rowid'
    )
    .all(id)

  return {
    base: {
      name: row.name,
      svgUrl: row.svg_url,
      regions,
      points: JSON.parse(row.calibration_points),
    },
  }
}
