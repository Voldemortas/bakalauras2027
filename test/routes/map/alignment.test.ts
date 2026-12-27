import {describe, expect, test} from 'bun:test'
import {updateTransformFromPoints} from 'src/routes/map/alignment.ts'

const fallback = {xOffset: 0, yOffset: 0, scaleX: 1, scaleY: 1, rotation: 0}

describe('updateTransformFromPoints', () => {
  test('returns fallback when fewer than 2 pairs', () => {
    expect(
      updateTransformFromPoints(
        [{label: 'A', base: {x: 0, y: 0}, overlay: {x: 1, y: 1}}],
        fallback
      )
    ).toEqual(fallback)
  })

  test('returns fallback for degenerate points', () => {
    expect(
      updateTransformFromPoints(
        [
          {label: 'A', base: {x: 1, y: 1}, overlay: {x: 2, y: 2}},
          {label: 'B', base: {x: 1, y: 1}, overlay: {x: 3, y: 3}},
          {label: 'C', base: {x: 1, y: 1}, overlay: {x: 4, y: 4}},
        ],
        fallback
      )
    ).toEqual(fallback)
  })

  test('computes transform for valid pairs', () => {
    const result = updateTransformFromPoints(
      [
        {label: 'A', base: {x: 0, y: 0}, overlay: {x: 10, y: 20}},
        {label: 'B', base: {x: 100, y: 0}, overlay: {x: 110, y: 20}},
        {label: 'C', base: {x: 0, y: 100}, overlay: {x: 10, y: 120}},
      ],
      fallback
    )
    expect(result.xOffset).toBe(10)
    expect(result.yOffset).toBe(20)
    expect(result.scaleX).toBe(1)
    expect(result.scaleY).toBe(1)
    expect(result.rotation).toBe(0)
  })
})
