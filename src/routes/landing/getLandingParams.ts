import {getDatabase} from 'src/db/connection.ts'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'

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
}

type MapRow = Omit<BrowsedMap, 'tags' | 'legends'>

const byCodeThenName = (a: BrowsedMap, b: BrowsedMap) =>
  Number(!a.mapCode) - Number(!b.mapCode) ||
  a.mapCode.localeCompare(b.mapCode, 'lt', {numeric: true}) ||
  a.name.localeCompare(b.name, 'lt')

export function getLandingParams(req: Request): {maps: BrowsedMap[]} {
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
          WHERE map = user_maps.id) AS paintedCount
      FROM user_maps JOIN map_bases ON map_bases.id = user_maps.map_base
      WHERE user_maps.is_published OR ?`
    )
    .all(Number(getSessionFromRequest(req) !== null))
  const tags = db.query<{tag: string}, [string]>(
    'SELECT tag FROM map_tags WHERE map = ? ORDER BY rowid'
  )
  const legends = db.query<{label: string}, [string]>(
    'SELECT label FROM legends WHERE map = ? ORDER BY position'
  )

  return {
    maps: rows
      .map((row) => ({
        ...row,
        tags: tags.all(row.id).map(({tag}) => tag),
        legends: legends.all(row.id).map(({label}) => label),
      }))
      .sort(byCodeThenName),
  }
}
