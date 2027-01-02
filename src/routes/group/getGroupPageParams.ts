import {
  getLandingParams,
  isRegionOf,
  type BrowsedMap,
} from 'src/routes/landing/getLandingParams.ts'
import type {BunRequest} from 'src/routes/types.ts'

export type GroupMode = 'combos' | 'similarity'

export type GroupPageRecord = {
  maps: BrowsedMap[]
  defaultBaseId?: string | null
  selectedIds?: string[]
  mode?: GroupMode
  region?: string
}

function getLinkedParams(
  req: Request,
  mode: GroupMode
): GroupPageRecord | null {
  const {maps, defaultBaseId} = getLandingParams(req)
  const {maps: linked, region} = (req as BunRequest).params
  const found = [...new Set(linked!.split(','))].flatMap(
    (wantedId) => maps.find(({id}) => id === wantedId) ?? []
  )
  const base = found[0]?.baseId
  const selectedIds = found
    .filter(({baseId}) => baseId === base)
    .map(({id}) => id)

  const params = {maps, defaultBaseId, mode, selectedIds}
  if (!base || !region) return params

  return isRegionOf(base, region) ? {...params, region} : null
}

export function getCombosPageParams(req: Request): GroupPageRecord | null {
  return getLinkedParams(req, 'combos')
}

export function getSimilarityPageParams(req: Request): GroupPageRecord | null {
  return getLinkedParams(req, 'similarity')
}
