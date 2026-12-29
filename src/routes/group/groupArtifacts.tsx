import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {mapSvgResponse} from 'src/routes/map/mapArtifacts.tsx'
import type {BunRequest} from 'src/routes/types.ts'
import {getGroupParams, getRegionParams} from './getGroupParams.ts'
import {comboLegends, comboPainted} from './groupCombos.ts'
import {scoreKeys, scorePainted, scoreValues} from './regionScores.ts'
import {UNTRANSFORMED} from './untransformed.ts'

export async function handleGroupSvg(req: BunRequest) {
  const record = getGroupParams(req)
  if (!record) return renderNotFound(req)
  const {base, maps, combos} = record

  return mapSvgResponse({
    svgUrl: base.svgUrl,
    regions: base.regions,
    transform: UNTRANSFORMED,
    painted: comboPainted(combos),
    title: base.name,
    legends: comboLegends(maps, combos),
    legendArea: base.legendArea,
  })
}

export async function handleRegionSvg(req: BunRequest) {
  const record = getRegionParams(req)
  if (!record) return renderNotFound(req)
  const {base, region, scores} = record
  const {name} = base.regions.find(({id}) => id === region)!

  return mapSvgResponse({
    svgUrl: base.svgUrl,
    regions: base.regions,
    transform: UNTRANSFORMED,
    painted: scorePainted(scores),
    selectedRegion: region,
    title: `Panašumas su: ${name}`,
    legends: scoreValues(scores[region]!),
    legendKeys: scoreKeys(scores[region]!),
    legendArea: base.legendArea,
  })
}
