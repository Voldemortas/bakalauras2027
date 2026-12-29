import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {NO_STORE} from 'src/routes/common/responses.ts'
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

const ALLOW_ORIGIN_HEADER = 'Access-Control-Allow-Origin'
const ANY_ORIGIN = '*'

export function handleMapData(req: BunRequest): Response {
  const record = getMapViewParams(req)
  if (!record) {
    const notFound = renderNotFound(req)
    notFound.headers.set(ALLOW_ORIGIN_HEADER, ANY_ORIGIN)
    return notFound
  }
  return Response.json(record, {
    headers: {
      [ALLOW_ORIGIN_HEADER]: ANY_ORIGIN,
      'Cache-Control': NO_STORE,
    },
  })
}
