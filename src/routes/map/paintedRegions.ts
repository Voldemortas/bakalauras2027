import type {MapRecord} from './mapDraft.ts'
import type {PaintedRegions} from './useMapDraft.tsx'

export function paintedRegions(
  legends: MapRecord['map']['legends']
): PaintedRegions {
  const painted: PaintedRegions = {}
  for (const {id, regions} of legends) {
    for (const region of regions) (painted[region] ??= []).push(id)
  }
  return painted
}
