import type {MapRecord} from './mapDraft.ts'
import type {PaintedRegions} from './useMapDraft.tsx'

export function paintedRegions(
  legends: Pick<MapRecord['map']['legends'][number], 'id' | 'regions'>[]
): PaintedRegions {
  const painted: PaintedRegions = {}
  for (const {id, regions} of legends) {
    for (const region of regions) (painted[region] ??= []).push(id)
  }
  return painted
}

export function paintRegions(
  painted: PaintedRegions,
  regionIds: string[],
  valueId: string,
  on: boolean,
  replace: boolean,
  hidden: string[]
): PaintedRegions {
  const next = {...painted}
  for (const id of regionIds) {
    const values = next[id] ?? []
    const others = values.filter((value) =>
      replace ? hidden.includes(value) : value !== valueId
    )
    if (on) {
      const kept = replace
        ? values.filter((value) => value === valueId || hidden.includes(value))
        : values
      next[id] = kept.includes(valueId) ? kept : [...kept, valueId]
    } else if (others.length) next[id] = others
    else delete next[id]
  }
  return next
}

export function visiblePainted(
  painted: PaintedRegions,
  hidden: string[]
): PaintedRegions {
  if (!hidden.length) return painted
  return Object.fromEntries(
    Object.entries(painted).map(([region, values]) => [
      region,
      values.filter((value) => !hidden.includes(value)),
    ])
  )
}

export function pickedPainted(
  painted: PaintedRegions,
  picked: string[]
): PaintedRegions {
  if (!picked.length) return painted
  return Object.fromEntries(
    Object.entries(painted).map(([region, values]) => [
      region,
      values.filter((value) => picked.includes(value)),
    ])
  )
}
