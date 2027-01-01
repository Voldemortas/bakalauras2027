import {publicJson} from 'src/routes/common/publicJson.ts'
import {selectMap} from 'src/routes/map/getMapEditParams.ts'
import type {MapBase, MapRecord} from 'src/routes/map/mapDraft.ts'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {combosOf, MAX_GROUP_MAPS, type Combo} from './groupCombos.ts'
import {MAX_SCORE, regionScores} from './regionScores.ts'

export type GroupMap = Pick<
  MapRecord['map'],
  'name' | 'mapCode' | 'source' | 'showNoData' | 'photoUrl' | 'transform'
> & {
  id: string
  legends: Omit<MapRecord['map']['legends'][number], 'color'>[]
}

export type Group = {
  base: Pick<MapBase, 'id' | 'name' | 'svgUrl' | 'regions' | 'legendArea'>
  maps: GroupMap[]
}

export type GroupRecord = Group & {combos: Combo[]}

export type RegionRecord = Group & {
  region: string
  scores: Record<string, number>
}

const idsOf = (req: Request) => [
  ...new Set((req as BunRequest).params.maps!.split(',')),
]

function selectGroup(req: Request, ids: string[]): Group | null {
  const isSignedIn = getSessionFromRequest(req) !== null
  const records = ids.map(selectMap)
  const found = records.filter(
    (record) =>
      record !== null &&
      record.base.id === records[0]?.base.id &&
      (record.map.isPublished || isSignedIn)
  )
  if (found.length !== records.length) return null

  const maps = records.map((record) => {
    const {name, mapCode, source, showNoData, photoUrl, transform, legends} =
      record!.map
    return {
      id: record!.id,
      name,
      mapCode,
      source,
      showNoData,
      photoUrl,
      transform,
      legends: legends.map(({color, ...legend}) => legend),
    }
  }) as GroupMap[]
  const {id, name, svgUrl, regions, legendArea} = records[0]!.base

  return {base: {id, name, svgUrl, regions, legendArea}, maps}
}

export function getGroupParams(req: Request): GroupRecord | null {
  const ids = idsOf(req)
  if (ids.length > MAX_GROUP_MAPS) return null

  const group = selectGroup(req, ids)
  const combos = group && combosOf(group.maps)

  return combos && {...group, combos}
}

export function getRegionsParams(req: Request): Group | null {
  return selectGroup(req, idsOf(req))
}

export function getRegionParams(req: Request): RegionRecord | null {
  const {region} = (req as BunRequest).params
  const group = getRegionsParams(req)
  const ids = group?.base.regions.map(({id}) => id)
  if (!ids?.includes(region!)) return null

  const scores = regionScores(group!.maps, ids, region!)
  if (scores[region!]! > MAX_SCORE) return null

  return {...group!, region: region!, scores}
}

export function handleGroupData(req: BunRequest): Response {
  return publicJson(req, getGroupParams(req))
}

export function handleRegionsData(req: BunRequest): Response {
  return publicJson(req, getRegionsParams(req))
}

export function handleRegionData(req: BunRequest): Response {
  return publicJson(req, getRegionParams(req))
}
