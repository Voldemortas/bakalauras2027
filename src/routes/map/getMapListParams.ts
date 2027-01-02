import {getDatabase} from 'src/db/connection.ts'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'

export type MapListItem = {
  id: string
  name: string
  baseId: string
  baseName: string
  createdBy: string | null
  editedAt: number
  isPublished: boolean
  isDefault: boolean
}

type MapRow = Omit<MapListItem, 'isPublished' | 'isDefault'> & {
  isPublished: number
  isDefault: number
}

export function getMapListParams(req: Request): {
  maps: MapListItem[]
  canSetDefault: boolean
} {
  const rows = getDatabase()
    .query<MapRow, []>(
      `SELECT user_maps.id, user_maps.name, map_base AS baseId,
        map_bases.name AS baseName,
        created_by AS createdBy, edited_at AS editedAt,
        user_maps.is_published AS isPublished,
        user_maps.is_default AS isDefault
      FROM user_maps JOIN map_bases ON map_bases.id = user_maps.map_base`
    )
    .all()

  return {
    canSetDefault: getSessionFromRequest(req)?.role === 'admin',
    maps: rows
      .map((row) => ({
        ...row,
        isPublished: Boolean(row.isPublished),
        isDefault: Boolean(row.isDefault),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'lt')),
  }
}
