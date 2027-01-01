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
    | 'showNoData'
    | 'transform'
    | 'legends'
  >
  base: Pick<MapBase, 'svgUrl' | 'regions'>
}

export type MapPageRecord = MapViewRecord & {
  details: {
    editedAt: number
    author: string | null
    isPublished: boolean
    canEdit: boolean
  }
}

export function getVisibleMap(req: Request) {
  const record = getMapEditParams(req)
  if (!record) return null
  const canEdit = getSessionFromRequest(req) !== null
  if (!record.map.isPublished && !canEdit) return null

  return {...record, canEdit}
}

function toViewRecord({
  id,
  map,
  base,
}: MapRecord & {base: MapBase}): MapViewRecord {
  const {
    name,
    mapCode,
    source,
    tags,
    photoUrl,
    showNoData,
    transform,
    legends,
  } = map
  const {svgUrl, regions} = base

  return {
    id,
    map: {
      name,
      mapCode,
      source,
      tags,
      photoUrl,
      showNoData,
      transform,
      legends,
    },
    base: {svgUrl, regions},
  }
}

export function getMapViewParams(req: Request): MapViewRecord | null {
  const record = getVisibleMap(req)
  return record && toViewRecord(record)
}

export function handleMapData(req: BunRequest): Response {
  return publicJson(req, getMapViewParams(req))
}
