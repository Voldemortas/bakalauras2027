import {publicJson} from 'src/routes/common/publicJson.ts'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {getMapEditParams} from './getMapEditParams.ts'
import type {MapBase, MapRecord} from './mapDraft.ts'

export type MapViewRecord = {
  id: string
  map: Pick<
    MapRecord['map'],
    | 'name'
    | 'mapCode'
    | 'source'
    | 'tags'
    | 'photoUrl'
    | 'transform'
    | 'legends'
  >
  base: Pick<MapBase, 'svgUrl' | 'regions'>
}

export function getMapViewParams(req: Request): MapViewRecord | null {
  const record = getMapEditParams(req)
  if (!record) return null
  if (!record.map.isPublished && !getSessionFromRequest(req)) return null

  const {name, mapCode, source, tags, photoUrl, transform, legends} = record.map
  const {svgUrl, regions} = record.base

  return {
    id: record.id,
    map: {name, mapCode, source, tags, photoUrl, transform, legends},
    base: {svgUrl, regions},
  }
}

export function handleMapData(req: BunRequest): Response {
  return publicJson(req, getMapViewParams(req))
}
