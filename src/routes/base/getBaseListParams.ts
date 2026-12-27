import {getDatabase} from 'src/db/connection.ts'

export type BaseListItem = {
  id: string
  name: string
  regionCount: number
  userMapCount: number
  isPublished: boolean
}

type BaseRow = Omit<BaseListItem, 'isPublished'> & {isPublished: number}

export function getBaseListParams(): {bases: BaseListItem[]} {
  const rows = getDatabase()
    .query<BaseRow, []>(
      `SELECT id, name, is_published AS isPublished,
        (SELECT COUNT(*) FROM regions WHERE map_base = map_bases.id) AS regionCount,
        (SELECT COUNT(*) FROM user_maps WHERE map_base = map_bases.id) AS userMapCount
      FROM map_bases`
    )
    .all()

  return {
    bases: rows
      .map((row) => ({...row, isPublished: Boolean(row.isPublished)}))
      .sort((a, b) => a.name.localeCompare(b.name, 'lt')),
  }
}
