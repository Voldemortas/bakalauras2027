import {getDatabase} from 'src/db/connection.ts'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import type {BunRequest} from 'src/routes/types.ts'

export type BrowsedMap = {
  id: string
  name: string
  mapCode: string
  tags: string[]
  legends: string[]
  baseId: string
  baseName: string
  regionCount: number
  paintedCount: number
  author: string | null
  editedAt: number
  isPublished: boolean
  isDefault: boolean
}

export type LandingRecord = {
  maps: BrowsedMap[]
  canEdit: boolean
  defaultBaseId: string | null
}

type MapRow = Omit<
  BrowsedMap,
  'tags' | 'legends' | 'isPublished' | 'isDefault'
> & {isPublished: number; isDefault: number}

const byCodeThenName = (a: BrowsedMap, b: BrowsedMap) =>
  Number(!a.mapCode) - Number(!b.mapCode) ||
  a.mapCode.localeCompare(b.mapCode, 'lt', {numeric: true}) ||
  a.name.localeCompare(b.name, 'lt')

export const isRegionOf = (baseId: string, region: string) =>
  getDatabase()
    .query('SELECT 1 FROM regions WHERE map_base = ? AND id = ?')
    .get(baseId, region) !== null

export function getLandingParams(req: Request): LandingRecord {
  const canEdit = getSessionFromRequest(req) !== null
  const db = getDatabase()
  const rows = db
    .query<MapRow, [number]>(
      `SELECT user_maps.id, user_maps.name,
        coalesce(map_code, '') AS mapCode, map_base AS baseId,
        map_bases.name AS baseName,
        (SELECT count(*) FROM regions
          WHERE regions.map_base = user_maps.map_base) AS regionCount,
        (SELECT count(DISTINCT region) FROM region_legends
          JOIN legends ON legends.id = legend
          WHERE map = user_maps.id) AS paintedCount,
        disclosed_info AS author, edited_at AS editedAt,
        user_maps.is_published AS isPublished,
        user_maps.is_default AS isDefault
      FROM user_maps JOIN map_bases ON map_bases.id = user_maps.map_base
      LEFT JOIN users ON username = created_by
      WHERE user_maps.is_published OR ?`
    )
    .all(Number(canEdit))
  const tags = db.query<{tag: string}, [string]>(
    'SELECT tag FROM map_tags WHERE map = ? ORDER BY rowid'
  )
  const legends = db.query<{label: string}, [string]>(
    'SELECT label FROM legends WHERE map = ? ORDER BY position'
  )

  const defaultBase = db
    .query<{id: string}, []>('SELECT id FROM map_bases WHERE is_default')
    .get()

  return {
    canEdit,
    defaultBaseId: defaultBase?.id ?? null,
    maps: rows
      .map((row) => ({
        ...row,
        isPublished: Boolean(row.isPublished),
        isDefault: Boolean(row.isDefault),
        tags: tags.all(row.id).map(({tag}) => tag),
        legends: legends.all(row.id).map(({label}) => label),
      }))
      .sort(byCodeThenName),
  }
}

export function getMapLandingParams(req: Request) {
  const {id, region} = (req as BunRequest).params
  const params = getLandingParams(req)
  const linked = params.maps.find((map) => map.id === id)
  if (!linked || (region && !isRegionOf(linked.baseId, region))) return null

  return {...params, mapId: linked.id, ...(region && {region})}
}
