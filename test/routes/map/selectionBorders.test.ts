import {describe, expect, test} from 'bun:test'
import {pathPoints} from 'src/routes/map/pathPoints.ts'
import {selectionBorders} from 'src/routes/map/selectionBorders.ts'

const rect = (
  id: string,
  x: number,
  y: number,
  width = 100,
  height = 100,
  transform = ''
) => ({
  id,
  d: `M${x} ${y}h${width}v${height}h${-width}z`,
  transform,
})

const bordersOf = (...outlines: ReturnType<typeof rect>[]) =>
  selectionBorders(
    outlines,
    outlines.map(({id}) => id)
  )

const segmentsOf = (borders: ReturnType<typeof bordersOf>) =>
  borders.flatMap(({d, transform}) =>
    pathPoints(d, transform).flatMap((line) =>
      line.slice(1).map((to, i) => ({from: line[i]!, to}))
    )
  )

const lengthOf = (borders: ReturnType<typeof bordersOf>) =>
  segmentsOf(borders).reduce(
    (sum, {from, to}) => sum + Math.hypot(to.x - from.x, to.y - from.y),
    0
  )

const isOnLine = (borders: ReturnType<typeof bordersOf>, x: number) =>
  segmentsOf(borders).some(
    ({from, to}) =>
      Math.abs(from.x - x) < 1 &&
      Math.abs(to.x - x) < 1 &&
      Math.abs(to.y - from.y) > 1
  )

describe('selectionBorders', () => {
  test('keeps the outline of a lone region as it was', () => {
    const region = rect('a', 0, 0)

    expect(bordersOf(region)).toEqual([region])
  })

  test('keeps the outlines of regions which do not touch', () => {
    const regions = [rect('a', 0, 0), rect('b', 300, 0)]

    expect(bordersOf(...regions)).toEqual(regions)
  })

  test('leaves out the border shared by two regions', () => {
    const borders = bordersOf(rect('a', 0, 0), rect('b', 100, 0))

    expect(isOnLine(borders, 100)).toBe(false)
    expect(lengthOf(borders)).toBeCloseTo(600, 0)
  })

  test('bridges a small gap between the borders', () => {
    const borders = bordersOf(rect('a', 0, 0), rect('b', 101, 0))

    expect(isOnLine(borders, 100)).toBe(false)
    expect(isOnLine(borders, 101)).toBe(false)
  })

  test('leaves out only the shared part of a longer border', () => {
    const borders = bordersOf(rect('a', 0, 0), rect('b', 100, 0, 100, 40))

    expect(lengthOf(borders)).toBeGreaterThan(590)
    expect(lengthOf(borders)).toBeLessThan(610)
  })

  test('outlines a hole left by a region which is not selected', () => {
    const outlines = [0, 1, 2].flatMap((row) =>
      [0, 1, 2].map((column) =>
        rect(`${row}${column}`, column * 100, row * 100)
      )
    )

    const borders = selectionBorders(
      outlines,
      outlines.map(({id}) => id).filter((id) => id !== '11')
    )

    expect(lengthOf(borders)).toBeGreaterThan(1580)
    expect(lengthOf(borders)).toBeLessThan(1620)
  })

  test('ignores regions which are not selected', () => {
    const region = rect('a', 0, 0)

    expect(selectionBorders([region, rect('b', 100, 0)], ['a'])).toEqual([
      region,
    ])
  })

  test('keeps the outlines of regions further apart than the tolerance', () => {
    const regions = [rect('a', 0, 0), rect('b', 110, 0)]

    expect(bordersOf(...regions)).toEqual(regions)
  })

  test('leaves out the borders between the shapes of one region', () => {
    const borders = bordersOf(rect('a', 0, 0), rect('a', 100, 0))

    expect(isOnLine(borders, 100)).toBe(false)
    expect(lengthOf(borders)).toBeCloseTo(600, 0)
  })

  test('keeps the outlines when most regions have no area', () => {
    const flat = [rect('a', 0, 0, 100, 0), rect('b', 0, 50, 100, 0)]
    const regions = [...flat, rect('c', 0, 100)]

    expect(bordersOf(...regions)).toEqual(regions)
  })

  test('compares the borders after their transforms', () => {
    const borders = bordersOf(
      rect('a', 0, 0),
      rect('b', 0, 0, 100, 100, 'translate(100 0)')
    )

    expect(isOnLine(borders, 100)).toBe(false)
    expect(lengthOf(borders)).toBeCloseTo(600, 0)
  })
})
