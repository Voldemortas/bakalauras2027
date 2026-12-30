import type {Point} from 'src/routes/base/calibration.ts'
import type {MapRegionOutline} from './mapOutlines.ts'
import {pathPoints} from './pathPoints.ts'
import {distanceTo, gapOf, segmentGrid, segmentsOf} from './regionNeighbours.ts'
import {isPointInPolygon} from './selectionLoop.ts'

const SAMPLES_PER_GAP = 4

type Outline = Pick<MapRegionOutline, 'id' | 'd' | 'transform'>

export function selectionBorders<T extends Outline>(
  outlines: T[],
  selectedIds: string[]
): T[] {
  const selected = outlines.filter(({id}) => selectedIds.includes(id))
  if (selected.length < 2) return selected

  const gap = gapOf(outlines)
  if (!(gap > 0)) return selected
  const shapes = selected.map(({d, transform}) => {
    const lines = pathPoints(d, transform)
    const points = lines.flat()
    const xs = points.map(({x}) => x)
    const ys = points.map(({y}) => y)
    return {
      lines,
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
    }
  })
  const near = segmentGrid(
    shapes.flatMap(({lines}, index) => segmentsOf(String(index), lines)),
    gap
  )

  const isInside = (point: Point, index: number) => {
    const {lines, left, right, top, bottom} = shapes[index]!
    return (
      point.x >= left &&
      point.x <= right &&
      point.y >= top &&
      point.y <= bottom &&
      lines.filter((line) => isPointInPolygon(point, line)).length % 2 === 1
    )
  }

  const isInternal = (point: Point, normal: Point, ownId: string) => {
    const others = new Set(
      near(point)
        .filter(
          (other) => other.id !== ownId && distanceTo(point, other) <= gap
        )
        .map(({id}) => id)
    )
    if (!others.size) return false
    const candidates = [ownId, ...others].map(Number)
    return [1, -1].every((side) => {
      const probe = {
        x: point.x + normal.x * gap * side,
        y: point.y + normal.y * gap * side,
      }
      return candidates.some((index) => isInside(probe, index))
    })
  }

  return selected.map((outline, index) => {
    const commands: string[] = []
    let last = ''
    let isTrimmed = false
    for (const {from, to} of segmentsOf(String(index), shapes[index]!.lines)) {
      const dx = to.x - from.x
      const dy = to.y - from.y
      const length = Math.hypot(dx, dy)
      if (!length) continue
      const normal = {x: -dy / length, y: dx / length}
      const pieces = Math.ceil((length / gap) * SAMPLES_PER_GAP) || 1
      const at = (i: number) =>
        `${from.x + (dx * i) / pieces} ${from.y + (dy * i) / pieces}`
      let start: number | undefined
      for (let i = 0; i <= pieces; i++) {
        const t = (i + 0.5) / pieces
        const isKept =
          i < pieces &&
          !isInternal(
            {x: from.x + dx * t, y: from.y + dy * t},
            normal,
            String(index)
          )
        if (i < pieces && !isKept) isTrimmed = true
        if (isKept) start ??= i
        else if (start !== undefined) {
          if (at(start) !== last) commands.push(`M${at(start)}`)
          last = at(i)
          commands.push(`L${last}`)
          start = undefined
        }
      }
    }
    return isTrimmed
      ? {...outline, d: commands.join(''), transform: ''}
      : outline
  })
}
