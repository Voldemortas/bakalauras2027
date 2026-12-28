import {getDatabase} from 'src/db/connection.ts'
import type {MapBase, MapRegion} from './mapDraft.ts'

export type BaseRow = {
  id: string
  name: string
  svgUrl: string
  points: string
}

export const SELECT_BASES = `SELECT id, name, svg_url AS svgUrl, calibration_points AS points
  FROM map_bases`

export function toMapBase(row: BaseRow): MapBase {
  const regions = getDatabase()
    .query<MapRegion, [string]>(
      'SELECT id, code, name FROM regions WHERE map_base = ? ORDER BY rowid'
    )
    .all(row.id)
  return {...row, points: JSON.parse(row.points), regions}
}
