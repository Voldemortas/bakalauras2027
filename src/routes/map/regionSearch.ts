import {searchKey} from 'src/routes/common/searchKey.ts'
import type {MapRegion} from './mapDraft.ts'

export function sortRegions(regions: MapRegion[]): MapRegion[] {
  return [...regions].sort((a, b) =>
    a.code.localeCompare(b.code, 'lt', {numeric: true})
  )
}

export function searchRegions(
  regions: MapRegion[],
  query: string
): MapRegion[] {
  const wanted = searchKey(query.trim())
  if (!wanted) return []
  return regions.filter(({code, name}) =>
    [code, name].some((field) => searchKey(field).includes(wanted))
  )
}
