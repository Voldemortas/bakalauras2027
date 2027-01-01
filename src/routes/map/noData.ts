import type {LegendValue, PaintedRegions} from './useMapDraft.tsx'

export const NO_DATA_STRIPE = '#a9b0a2'

export const NO_DATA: LegendValue = {
  id: 'no-data',
  label: 'Nėra duomenų',
  color: `repeating-linear-gradient(45deg, ${NO_DATA_STRIPE} 0 1.5px, transparent 1.5px 5px)`,
}

export function withNoData({
  isShown,
  painted,
  legends,
  regions,
}: {
  isShown: boolean
  painted: PaintedRegions
  legends: LegendValue[]
  regions: {id: string}[]
}): {painted: PaintedRegions; legends: LegendValue[]; emptyCount: number} {
  const empty = isShown ? regions.filter(({id}) => !painted[id]?.length) : []
  if (!empty.length) return {painted, legends, emptyCount: 0}
  return {
    painted: {
      ...painted,
      ...Object.fromEntries(empty.map(({id}) => [id, [NO_DATA.id]])),
    },
    legends: [...legends, NO_DATA],
    emptyCount: empty.length,
  }
}
