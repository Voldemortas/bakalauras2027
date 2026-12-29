import {publicJson} from 'src/routes/common/publicJson.ts'
import {selectMap} from 'src/routes/map/getMapEditParams.ts'
import type {MapBase, MapRecord} from 'src/routes/map/mapDraft.ts'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {combosOf, MAX_GROUP_MAPS, type Combo} from './groupCombos.ts'

export type GroupMap = Pick<MapRecord['map'], 'name' | 'mapCode' | 'source'> & {
  id: string
  legends: Omit<MapRecord['map']['legends'][number], 'color'>[]
}

export type GroupRecord = {
  base: Pick<MapBase, 'id' | 'name' | 'svgUrl' | 'regions' | 'legendArea'>
  maps: GroupMap[]
  combos: Combo[]
}

export function getGroupParams(req: Request): GroupRecord | null {
  const {maps: list} = (req as BunRequest).params
  const isSignedIn = getSessionFromRequest(req) !== null
  const ids = [...new Set(list!.split(','))]
  if (ids.length > MAX_GROUP_MAPS) return null

  const records = ids.map(selectMap)
  const found = records.filter(
    (record) =>
      record !== null &&
      record.base.id === records[0]?.base.id &&
      (record.map.isPublished || isSignedIn)
  )
  if (found.length !== records.length) return null

  const maps = records.map((record) => {
    const {name, mapCode, source, legends} = record!.map
    return {
      id: record!.id,
      name,
      mapCode,
      source,
      legends: legends.map(({color, ...legend}) => legend),
    }
  }) as GroupMap[]
  const {id, name, svgUrl, regions, legendArea} = records[0]!.base

  const combos = combosOf(maps)

  return combos && {base: {id, name, svgUrl, regions, legendArea}, maps, combos}
}

export function handleGroupData(req: BunRequest): Response {
  return publicJson(req, getGroupParams(req))
}
