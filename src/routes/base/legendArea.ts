import type {Point} from './calibration.ts'
import type {ViewBox} from './parseBaseSvg.ts'

export type LegendArea = Point[] | null

export function areaRect(area: LegendArea, viewBox: ViewBox): ViewBox {
  if (!area) return viewBox
  const xs = area.map(({x}) => x)
  const ys = area.map(({y}) => y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return {x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y}
}
