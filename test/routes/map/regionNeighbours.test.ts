import {describe, expect, test} from 'bun:test'
import {pathPoints} from 'src/routes/map/pathPoints.ts'
import {
  regionNeighbours,
  sameValuesArea,
} from 'src/routes/map/regionNeighbours.ts'

const square = (id: string, x: number, y: number, transform = '') => ({
  id,
  d: `M${x} ${y}h10v10h-10z`,
  transform,
})

const neighboursOfA = (...others: ReturnType<typeof square>[]) => [
  ...regionNeighbours([square('a', 0, 0), ...others]).get('a')!,
]

describe('pathPoints', () => {
  test('reads absolute, relative and implicit line commands', () => {
    expect(pathPoints('M1 2L3 2V4H1z')).toEqual([
      [
        {x: 1, y: 2},
        {x: 3, y: 2},
        {x: 3, y: 4},
        {x: 1, y: 4},
        {x: 1, y: 2},
      ],
    ])
    expect(pathPoints('m1,1 2,0 0,2z m5-1 1.5.5')).toEqual([
      [
        {x: 1, y: 1},
        {x: 3, y: 1},
        {x: 3, y: 3},
        {x: 1, y: 1},
      ],
      [
        {x: 6, y: 0},
        {x: 7.5, y: 0.5},
      ],
    ])
  })

  test.each([
    ['C', 'M0 0C0 5 10 5 10 0', 4, 5, 3.75],
    ['Q', 'M0 0Q5 5 10 0', 4, 5, 2.5],
    ['S', 'M0 0c0 5 5 5 5 0s5 -5 5 0', 12, 7.5, -3.75],
    ['T', 'M0 0q2.5 5 5 0t5 0', 12, 7.5, -2.5],
  ])('follows the %s curve', (_, d, index, x, y) => {
    const [points] = pathPoints(d)

    expect(points![index]!.x).toBeCloseTo(x)
    expect(points![index]!.y).toBeCloseTo(y)
    expect(points!.at(-1)).toEqual({x: 10, y: 0})
  })

  test.each([
    ['5 5 0 0 1', -5, 0],
    ['5 5 0 0 0', 0, 5],
    ['10 10 0 0 1', -1.34, 0],
    ['10 10 0 0 0', 0, 1.34],
    ['10 10 0 1 1', -18.66, 0],
    ['10 10 0 1 0', 0, 18.66],
  ])('follows the arc %s', (arc, top, bottom) => {
    const [points] = pathPoints(`M0 0A${arc} 10 0`)
    const ys = points!.map(({y}) => y)

    expect(Math.min(...ys)).toBeCloseTo(top, 0)
    expect(Math.max(...ys)).toBeCloseTo(bottom, 0)
    expect(points!.at(-1)!.x).toBeCloseTo(10)
  })

  test('reads arc flags written without separators', () => {
    expect(pathPoints('M0 0A5 5 0 0110 0')).toEqual(
      pathPoints('M0 0A5 5 0 0 1 10 0')
    )
  })

  test('applies transforms from the inside out', () => {
    const [points] = pathPoints(
      'M1 0h1',
      'translate(10 20) rotate(90) scale(2)'
    )

    expect(points![0]!.x).toBeCloseTo(10)
    expect(points![0]!.y).toBeCloseTo(22)
    expect(points![1]!.y).toBeCloseTo(24)
  })
})

describe('regionNeighbours', () => {
  test.each([
    ['a shared border', square('b', 10, 0), ['b']],
    ['a partly shared border', square('b', 10, 5), ['b']],
    ['a short shared border', square('b', 10, 9.4), ['b']],
    ['a small gap', square('b', 10.2, 0), ['b']],
    ['a transform', square('b', 0, 0, 'translate(10)'), ['b']],
    ['a corner', square('b', 10, 10), []],
    ['a corner behind a small gap', square('b', 10.1, 10.1), []],
    ['a wide gap', square('b', 12, 0), []],
  ])('judges %s', (_, other, expected) => {
    expect(neighboursOfA(other)).toEqual(expected)
  })

  test('joins the paths of one region', () => {
    expect(neighboursOfA(square('b', 40, 0), square('b', 10, 0))).toEqual(['b'])
  })
})

describe('sameValuesArea', () => {
  const row = regionNeighbours(
    ['a', 'b', 'c', 'd'].map((id, i) => square(id, i * 10, 0))
  )

  test('spreads through neighbours with the same set of values', () => {
    const painted = {a: ['x', 'y'], b: ['y', 'x'], c: ['x'], d: ['x', 'y']}

    expect(sameValuesArea('a', row, painted)).toEqual(['a', 'b'])
  })

  test('treats missing and empty values alike', () => {
    expect(sameValuesArea('b', row, {a: ['x'], c: []})).toEqual(['b', 'c', 'd'])
  })
})
