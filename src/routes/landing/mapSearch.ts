import {searchKey} from 'src/routes/common/searchKey.ts'
import {plainText} from 'src/routes/map/markup.tsx'
import {hasTag} from 'src/routes/map/tags.ts'
import type {BrowsedMap} from './getLandingParams.ts'

export function searchMaps(
  maps: BrowsedMap[],
  query: string,
  baseId: string,
  tags: string[]
): BrowsedMap[] {
  const wanted = searchKey(query.trim())
  return maps.filter(
    (map) =>
      map.baseId === baseId &&
      (!tags.length || tags.some((tag) => hasTag(map.tags, tag))) &&
      [map.mapCode, map.name, ...map.tags, ...map.legends].some((field) =>
        searchKey(plainText(field)).includes(wanted)
      )
  )
}
