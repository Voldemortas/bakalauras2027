import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {getMapEditParams} from './getMapEditParams.ts'
import type {MapBase, MapRecord} from './mapDraft.ts'

export type MapViewRecord = {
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
    map: {name, mapCode, source, tags, photoUrl, transform, legends},
    base: {svgUrl, regions},
  }
}

export function handleMapData(req: BunRequest): Response {
  const record = getMapViewParams(req)
  if (!record) return new Response(null, {status: 404})
  return Response.json(record, {
    headers: {'Cache-Control': 'private, no-store'},
  })
}
