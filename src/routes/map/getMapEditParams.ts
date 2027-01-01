import {getDatabase} from 'src/db/connection.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {SELECT_BASES, toMapBase, type BaseRow} from './getMapBase.ts'
import type {MapBase, MapRecord} from './mapDraft.ts'
import {selectTagHints} from './selectTagHints.ts'

type MapRow = {
  name: string
  baseId: string
  photoUrl: string
  isPublished: number
  showNoData: number
  mapCode: string
  source: string
  transform: string
  alignmentPoints: string
  legendArea: string | null
}

type LegendRow = {id: string; label: string; color: string}

export function getMapEditPageParams(req: Request) {
  const record = getMapEditParams(req)
  return record && {...record, tagHints: selectTagHints()}
}

export function getMapEditParams(req: Request) {
  return selectMap((req as BunRequest).params.id!)
}

export function selectMap(id: string): (MapRecord & {base: MapBase}) | null {
  const db = getDatabase()
  const row = db
    .query<MapRow, [string]>(
      `SELECT name, map_base AS baseId, map_photo_url AS photoUrl,
        is_published AS isPublished, show_no_data AS showNoData,
        coalesce(map_code, '') AS mapCode, source,
        transform,
        alignment_points AS alignmentPoints, legend_area AS legendArea
      FROM user_maps WHERE id = ?`
    )
    .get(id)
  if (!row) return null

  const regions = db.query<{region: string}, [string]>(
    'SELECT region FROM region_legends WHERE legend = ? ORDER BY rowid'
  )
  const legends = db
    .query<LegendRow, [string]>(
      'SELECT id, label, color FROM legends WHERE map = ? ORDER BY position'
    )
    .all(id)
    .map((legend) => ({
      ...legend,
      regions: regions.all(legend.id).map(({region}) => region),
    }))
  const tags = db
    .query<{tag: string}, [string]>(
      'SELECT tag FROM map_tags WHERE map = ? ORDER BY rowid'
    )
    .all(id)
    .map(({tag}) => tag)
  const base = db
    .query<BaseRow, [string]>(`${SELECT_BASES} WHERE id = ?`)
    .get(row.baseId)!

  return {
    id,
    map: {
      ...row,
      isPublished: Boolean(row.isPublished),
      showNoData: Boolean(row.showNoData),
      transform: JSON.parse(row.transform),
      alignmentPoints: JSON.parse(row.alignmentPoints),
      legendArea: row.legendArea ? JSON.parse(row.legendArea) : null,
      legends,
      tags,
    },
    base: toMapBase(base),
  }
}
