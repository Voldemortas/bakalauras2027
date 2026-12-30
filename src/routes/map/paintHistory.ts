import type {PaintedRegions} from './useMapDraft.tsx'

export type PaintHistory = {
  painted: PaintedRegions
  past: PaintedRegions[]
  future: PaintedRegions[]
  stroke?: object
}

function samePainted(first: PaintedRegions, second: PaintedRegions) {
  const regions = Object.keys(first)
  return (
    regions.length === Object.keys(second).length &&
    regions.every((region) => first[region]!.join() === second[region]?.join())
  )
}

export function recordPaint(
  history: PaintHistory,
  painted: PaintedRegions,
  stroke?: object
): PaintHistory {
  if (samePainted(history.painted, painted)) return history
  const isSameStroke = stroke !== undefined && stroke === history.stroke
  return {
    painted,
    past: isSameStroke ? history.past : [...history.past, history.painted],
    future: [],
    stroke,
  }
}

export function undoPaint(history: PaintHistory): PaintHistory {
  const previous = history.past.at(-1)
  if (!previous) return history
  return {
    painted: previous,
    past: history.past.slice(0, -1),
    future: [...history.future, history.painted],
    stroke: undefined,
  }
}

export function redoPaint(history: PaintHistory): PaintHistory {
  const next = history.future.at(-1)
  if (!next) return history
  return {
    painted: next,
    past: [...history.past, history.painted],
    future: history.future.slice(0, -1),
    stroke: undefined,
  }
}

function withoutValue(
  painted: PaintedRegions,
  valueId: string
): PaintedRegions {
  return Object.fromEntries(
    Object.entries(painted).flatMap(([region, values]) => {
      const kept = values.filter((value) => value !== valueId)
      return kept.length ? [[region, kept]] : []
    })
  )
}

export function forgetValue(
  history: PaintHistory,
  valueId: string
): PaintHistory {
  const painted = withoutValue(history.painted, valueId)
  const forget = (states: PaintedRegions[]) =>
    states.reduceRight<PaintedRegions[]>((kept, state) => {
      const stripped = withoutValue(state, valueId)
      return samePainted(stripped, kept[0] ?? painted)
        ? kept
        : [stripped, ...kept]
    }, [])
  return {
    painted,
    past: forget(history.past),
    future: forget(history.future),
    stroke: undefined,
  }
}
