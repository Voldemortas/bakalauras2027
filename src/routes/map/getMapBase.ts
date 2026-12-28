import {getDatabase} from 'src/db/connection.ts'
import type {MapBase, MapRegion} from './mapDraft.ts'

export type BaseRow = {
  id: string
  name: string
  svgUrl: string
  points: string
  legendArea: string | null
  specialCharacters: string
}

export const SELECT_BASES = `SELECT id, name, svg_url AS svgUrl, calibration_points AS points,
  legend_area AS legendArea, special_characters AS specialCharacters
  FROM map_bases`

export function toMapBase(row: BaseRow): MapBase {
  const regions = getDatabase()
    .query<MapRegion, [string]>(
      'SELECT id, code, name FROM regions WHERE map_base = ? ORDER BY rowid'
    )
    .all(row.id)
  return {
    ...row,
    points: JSON.parse(row.points),
    legendArea: row.legendArea ? JSON.parse(row.legendArea) : null,
    regions,
  }
}
