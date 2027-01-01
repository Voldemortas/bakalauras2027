import {plainText} from 'src/routes/map/markup.tsx'
import {withNoData} from 'src/routes/map/noData.ts'
import {paintedRegions} from 'src/routes/map/paintedRegions.ts'
import type {LegendValue, PaintedRegions} from 'src/routes/map/useMapDraft.tsx'
import {comboColor} from './comboColor.ts'
import type {GroupMap, GroupRecord} from './getGroupParams.ts'

export const EMPTY_SET = '∅'
export const MAX_GROUP_MAPS = 6
export const MAX_COMBOS = 500

export type Combo = {
  id: string
  color: string
  values: string[]
  regions: string[]
}

const valuesOf = (maps: GroupMap[]) => maps.flatMap(({legends}) => legends)

function groupPainted(maps: GroupMap[]): PaintedRegions {
  return paintedRegions(valuesOf(maps))
}

function regionCombos(maps: GroupMap[], region: string) {
  let partial: string[][] = [[]]
  for (const {legends} of maps) {
    const own = legends.filter(({regions}) => regions.includes(region))
    if (!own.length) continue
    if (partial.length * own.length > MAX_COMBOS) return null
    partial = partial.flatMap((values) => own.map(({id}) => [...values, id]))
  }
  return partial
}

export function combosOf(maps: GroupMap[]): Combo[] | null {
  const combos = new Map<string, Omit<Combo, 'id' | 'color'>>()
  for (const region of Object.keys(groupPainted(maps))) {
    const found = regionCombos(maps, region)
    if (!found) return null
    for (const values of found) {
      const key = values.join()
      const combo = combos.get(key) ?? {values, regions: []}
      combo.regions.push(region)
      combos.set(key, combo)
    }
    if (combos.size > MAX_COMBOS) return null
  }
  return Array.from(combos.values())
    .sort((a, b) => b.regions.length - a.regions.length)
    .map((combo, index) => ({
      id: `combo-${index}`,
      color: comboColor(index),
      ...combo,
    }))
}

export function comboLegends(maps: GroupMap[], combos: Combo[]): LegendValue[] {
  const labelled = maps.map(({name, mapCode, legends}) => {
    const suffix = maps.length > 1 ? ` (${mapCode || plainText(name)})` : ''
    return {
      empty: `${EMPTY_SET}${suffix}`,
      labels: new Map(
        legends.map(({id, label}) => [id, `${label || '—'}${suffix}`])
      ),
    }
  })
  return combos.map(({id, color, values}) => ({
    id,
    color,
    label: labelled
      .map(({empty, labels}) => {
        const value = values.find((candidate) => labels.has(candidate))
        return value ? labels.get(value) : empty
      })
      .join(' + '),
  }))
}

export function comboPainted(combos: Combo[]): PaintedRegions {
  return paintedRegions(combos)
}

export function shownCombos({base, maps, combos}: GroupRecord) {
  return withNoData({
    isShown: maps.every(({showNoData}) => showNoData),
    painted: comboPainted(combos),
    legends: comboLegends(maps, combos),
    regions: base.regions,
  })
}
