import {getDatabase} from 'src/db/connection.ts'

export type MapListItem = {
  id: string
  name: string
  baseName: string
  createdBy: string | null
  editedAt: number
  isPublished: boolean
}

type MapRow = Omit<MapListItem, 'isPublished'> & {isPublished: number}

export function getMapListParams(): {maps: MapListItem[]} {
  const rows = getDatabase()
    .query<MapRow, []>(
      `SELECT user_maps.id, user_maps.name, map_bases.name AS baseName,
        created_by AS createdBy, edited_at AS editedAt,
        user_maps.is_published AS isPublished
      FROM user_maps JOIN map_bases ON map_bases.id = user_maps.map_base`
    )
    .all()

  return {
    maps: rows
      .map((row) => ({...row, isPublished: Boolean(row.isPublished)}))
      .sort((a, b) => a.name.localeCompare(b.name, 'lt')),
  }
}
