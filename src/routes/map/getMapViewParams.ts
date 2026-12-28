import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import {getMapEditParams} from './getMapEditParams.ts'
import type {MapBase, MapRecord} from './mapDraft.ts'

export type MapViewRecord = {
  map: Pick<
    MapRecord['map'],
    'name' | 'mapCode' | 'tags' | 'photoUrl' | 'transform' | 'legends'
  >
  base: Pick<MapBase, 'svgUrl' | 'regions'>
}

export function getMapViewParams(req: Request): MapViewRecord | null {
  const record = getMapEditParams(req)
  if (!record) return null
  if (!record.map.isPublished && !getSessionFromRequest(req)) return null

  const {name, mapCode, tags, photoUrl, transform, legends} = record.map
  const {svgUrl, regions} = record.base

  return {
    map: {name, mapCode, tags, photoUrl, transform, legends},
    base: {svgUrl, regions},
  }
}
