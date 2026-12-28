import {plainText} from 'src/routes/map/markup.tsx'
import type {BrowsedMap} from './getLandingParams.ts'

const searchKey = (text: string) =>
  text.normalize('NFC').toLocaleLowerCase('lt')

export function searchMaps(
  maps: BrowsedMap[],
  query: string,
  baseId: string
): BrowsedMap[] {
  const wanted = searchKey(query.trim())
  return maps.filter(
    (map) =>
      (!baseId || map.baseId === baseId) &&
      [map.mapCode, map.name, ...map.tags, ...map.legends].some((field) =>
        searchKey(plainText(field)).includes(wanted)
      )
  )
}
