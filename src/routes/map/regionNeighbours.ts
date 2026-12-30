import type {Point} from 'src/routes/base/calibration.ts'
import type {MapRegionOutline} from './mapOutlines.ts'
import {pathPoints} from './pathPoints.ts'

const GAP_PER_REGION_SIZE = 0.03
const NEAR_BORDER_PER_GAP = 4
const SHARED_BORDER_PER_GAP = 0.5
const SHARED_DISTANCE_PER_GAP = 1 / 30
const SAMPLES_PER_GAP = 4

type Segment = {id: string; from: Point; to: Point}

function median(values: number[]) {
  return values.sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0
}

function sizeOf(segments: Segment[]) {
  const xs = segments.map(({from}) => from.x)
  const ys = segments.map(({from}) => from.y)
  return Math.sqrt(
    (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))
  )
}

export function distanceTo({x, y}: Point, {from, to}: Segment) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const along = ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy)
  const t = Math.max(0, Math.min(1, along || 0))
  return Math.hypot(x - from.x - dx * t, y - from.y - dy * t)
}

export function segmentsOf(id: string, lines: Point[][]): Segment[] {
  return lines.flatMap((line) =>
    line.slice(1).map((to, i) => ({id, from: line[i]!, to}))
  )
}

function gapBetween(regions: Segment[][]) {
  return (
    median(regions.filter(({length}) => length).map(sizeOf)) *
    GAP_PER_REGION_SIZE
  )
}

function segmentsById(
  outlines: Pick<MapRegionOutline, 'id' | 'd' | 'transform'>[]
) {
  const regions = new Map<string, Segment[]>()
  for (const {id, d, transform} of outlines) {
    const segments = regions.get(id) ?? []
    segments.push(...segmentsOf(id, pathPoints(d, transform)))
    regions.set(id, segments)
  }
  return regions
}

export function gapOf(
  outlines: Pick<MapRegionOutline, 'id' | 'd' | 'transform'>[]
) {
  return gapBetween([...segmentsById(outlines).values()])
}

export function segmentGrid(segments: Segment[], gap: number) {
  const cellSize = gap * 8
  const cells = new Map<string, Segment[]>()
  const cellOf = (value: number) => Math.floor(value / cellSize)
  for (const segment of segments) {
    const {from, to} = segment
    const right = cellOf(Math.max(from.x, to.x) + gap)
    const bottom = cellOf(Math.max(from.y, to.y) + gap)
    for (let x = cellOf(Math.min(from.x, to.x) - gap); x <= right; x++) {
      for (let y = cellOf(Math.min(from.y, to.y) - gap); y <= bottom; y++) {
        const key = `${x} ${y}`
        const cell = cells.get(key)
        if (cell) cell.push(segment)
        else cells.set(key, [segment])
      }
    }
  }
  return ({x, y}: Point) => cells.get(`${cellOf(x)} ${cellOf(y)}`) ?? []
}

export function regionNeighbours(
  outlines: Pick<MapRegionOutline, 'id' | 'd' | 'transform'>[]
): Map<string, Set<string>> {
  const regions = segmentsById(outlines)

  const neighbours = new Map(
    [...regions.keys()].map((id) => [id, new Set<string>()])
  )
  const gap = gapBetween([...regions.values()])
  if (!(gap > 0)) return neighbours

  const nearby = segmentGrid([...regions.values()].flat(), gap)

  for (const [id, segments] of regions) {
    const near = new Map<string, number>()
    const shared = new Map<string, number>()
    for (const {from, to} of segments) {
      const length = Math.hypot(to.x - from.x, to.y - from.y)
      const pieces = Math.ceil((length / gap) * SAMPLES_PER_GAP)
      for (let i = 0; i < pieces; i++) {
        const t = (i + 0.5) / pieces
        const point = {
          x: from.x + (to.x - from.x) * t,
          y: from.y + (to.y - from.y) * t,
        }
        const distances = new Map<string, number>()
        for (const other of nearby(point)) {
          if (other.id === id) continue
          const distance = distanceTo(point, other)
          if (distance <= (distances.get(other.id) ?? gap)) {
            distances.set(other.id, distance)
          }
        }
        for (const [other, distance] of distances) {
          near.set(other, (near.get(other) ?? 0) + length / pieces)
          if (distance <= gap * SHARED_DISTANCE_PER_GAP) {
            shared.set(other, (shared.get(other) ?? 0) + length / pieces)
          }
        }
      }
    }
    for (const [other, length] of near) {
      const isBorder =
        length >= gap * NEAR_BORDER_PER_GAP ||
        (shared.get(other) ?? 0) >= gap * SHARED_BORDER_PER_GAP
      if (!isBorder) continue
      neighbours.get(id)!.add(other)
      neighbours.get(other)!.add(id)
    }
  }
  return neighbours
}

export function sameValuesArea(
  startId: string,
  neighbours: Map<string, Set<string>>,
  painted: Record<string, string[]>
): string[] {
  const keyOf = (id: string) => [...(painted[id] ?? [])].sort().join(' ')
  const key = keyOf(startId)
  const area = new Set([startId])
  for (const id of area) {
    for (const next of neighbours.get(id) ?? []) {
      if (keyOf(next) === key) area.add(next)
    }
  }
  return [...area]
}
