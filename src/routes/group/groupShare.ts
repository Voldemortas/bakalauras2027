import {regionPath} from 'src/routes/common/regionPath.ts'
import type {Group} from './getGroupParams.ts'
import {MAX_SCORE, regionScores} from './regionScores.ts'

export function comboShare(ids: string[], region: string | null) {
  const path = `/overlay/${ids.join()}`
  return {path, linkPath: regionPath(path, region)}
}

export function similarityShare(
  ids: string[],
  region: string | null,
  group: Group | undefined
) {
  const path = `/similarity/${ids.join()}`
  const regions = group?.base.regions.map(({id}) => id) ?? []
  const isPointShared =
    region !== null &&
    regions.includes(region) &&
    regionScores(group!.maps, regions, region)[region]! <= MAX_SCORE
  return isPointShared ? {path: `${path}/${region}`} : {path, isDataOnly: true}
}
