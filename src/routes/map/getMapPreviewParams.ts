import {getDatabase} from 'src/db/connection.ts'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {getMapEditParams} from './getMapEditParams.ts'
import type {MapBase, MapRecord} from './mapDraft.ts'

export type MapPreviewRecord = Pick<MapRecord, 'id'> & {
  map: Omit<MapRecord['map'], 'mapCode' | 'source' | 'tags'>
  base: MapBase
  editedAt: number
  author: string | null
  canEdit: boolean
}

export function getMapPreviewParams(req: Request): MapPreviewRecord | null {
  const record = getMapEditParams(req)
  if (!record) return null
  const canEdit = getSessionFromRequest(req) !== null
  if (!record.map.isPublished && !canEdit) return null

  const {author, editedAt} = getDatabase()
    .query<{author: string | null; editedAt: number}, [string]>(
      `SELECT disclosed_info AS author, edited_at AS editedAt
      FROM user_maps LEFT JOIN users ON username = created_by WHERE id = ?`
    )
    .get((req as BunRequest).params.id!)!

  const {mapCode, source, tags, ...map} = record.map

  return {...record, map, author, editedAt, canEdit}
}
