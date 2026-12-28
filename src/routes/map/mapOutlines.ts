import {
  findOutlinesByCodes,
  type ParsedSvg,
  type RegionOutline,
} from 'src/routes/base/parseBaseSvg.ts'
import type {MapBase} from './mapDraft.ts'

export type MapRegionOutline = RegionOutline & {id: string; name: string}

export function mapOutlines(
  svg: ParsedSvg,
  regions: MapBase['regions']
): MapRegionOutline[] {
  const byCode = new Map(regions.map((region) => [region.code, region]))
  return findOutlinesByCodes(svg.paths, [...byCode.keys()]).map((outline) => {
    const {id, name} = byCode.get(outline.code)!
    return {...outline, id, name}
  })
}
