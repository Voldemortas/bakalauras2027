import type {LegendValue, PaintedRegions} from 'src/routes/map/useMapDraft.tsx'
import getCividisValue from './cividis.ts'
import type {GroupMap} from './getGroupParams.ts'

export const MAX_SCORE = 255

const KEY_STEPS = 6

export function regionScores(
  maps: GroupMap[],
  regions: string[],
  mainRegion: string
): Record<string, number> {
  const scores = Object.fromEntries(regions.map((region) => [region, 0]))
  const isEmpty = !maps.some(({legends}) =>
    legends.some((legend) => legend.regions.includes(mainRegion))
  )
  for (const {legends} of maps) {
    const valued = new Set(legends.flatMap((legend) => legend.regions))
    const shared = new Set(
      legends
        .filter((legend) => legend.regions.includes(mainRegion))
        .flatMap((legend) => legend.regions)
    )
    const matching = isEmpty
      ? regions.filter((region) => !valued.has(region))
      : shared
    for (const region of matching) {
      if (region in scores) scores[region]!++
    }
  }
  return scores
}

export const scoreId = (score: number) => `score-${score}`

const scoreValue = (score: number, total: number): LegendValue => ({
  id: scoreId(score),
  label: `${score} / ${total}`,
  color: getCividisValue(total && score / total)!,
})

export function scoreValues(total: number): LegendValue[] {
  return Array.from({length: total + 1}, (_, score) => scoreValue(score, total))
}

export function scoreKeys(total: number): LegendValue[] {
  const steps = Math.min(total, KEY_STEPS)
  if (!steps) return scoreValues(total)
  return Array.from({length: steps + 1}, (_, index) =>
    scoreValue(Math.round(((steps - index) * total) / steps), total)
  )
}

export function scorePainted(scores: Record<string, number>): PaintedRegions {
  return Object.fromEntries(
    Object.entries(scores).map(([region, score]) => [region, [scoreId(score)]])
  )
}
