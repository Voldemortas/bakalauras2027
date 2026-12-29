import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {mapSvgResponse} from 'src/routes/map/mapArtifacts.tsx'
import type {BunRequest} from 'src/routes/types.ts'
import {getGroupParams} from './getGroupParams.ts'
import {comboLegends, comboPainted} from './groupCombos.ts'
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
