import {getDatabase} from 'src/db/connection.ts'
import type {MapBase, MapRegion} from './mapDraft.ts'

type BaseRow = {
  id: string
  name: string
  svgUrl: string
  points: string
}

export function getMapNewParams(): {bases: MapBase[]} {
  const db = getDatabase()
  const regions = db.query<MapRegion, [string]>(
    'SELECT id, code, name FROM regions WHERE map_base = ? ORDER BY rowid'
  )
  const rows = db
    .query<BaseRow, []>(
      `SELECT id, name, svg_url AS svgUrl, calibration_points AS points
      FROM map_bases WHERE is_published = 1`
    )
    .all()

  return {
    bases: rows
      .sort((a, b) => a.name.localeCompare(b.name, 'lt'))
      .map((row) => ({
        ...row,
        points: JSON.parse(row.points),
        regions: regions.all(row.id),
      })),
  }
}
