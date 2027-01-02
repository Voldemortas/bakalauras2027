import type {BrowsedMap} from './getLandingParams.ts'

export function openingMap(
  maps: BrowsedMap[],
  baseId: string
): BrowsedMap | undefined {
  const ofBase = maps.filter((map) => map.baseId === baseId)
  return (
    ofBase.find((map) => map.isDefault) ?? ofBase.find((map) => map.isPublished)
  )
}
