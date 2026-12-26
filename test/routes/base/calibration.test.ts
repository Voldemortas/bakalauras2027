import {describe, expect, test} from 'bun:test'
import {
  calibrationProblems,
  toViewBoxPoint,
} from 'src/routes/base/calibration.ts'

const viewBox = {x: 100, y: 50, width: 400, height: 200}

describe('toViewBoxPoint', () => {
  const rect = {left: 10, top: 20, width: 200, height: 100}

  test('converts a click into viewBox coordinates', () => {
    expect(toViewBoxPoint({x: 60, y: 45}, rect, viewBox)).toEqual({
      x: 200,
      y: 100,
    })
  })

  test('accounts for the letterboxing of a differently shaped element', () => {
    expect(
      toViewBoxPoint({x: 60, y: 95}, {...rect, height: 200}, viewBox)
    ).toEqual({x: 200, y: 100})
    expect(
      toViewBoxPoint({x: 160, y: 45}, {...rect, width: 400}, viewBox)
    ).toEqual({x: 200, y: 100})
  })

  test('rounds to three decimals', () => {
    expect(
      toViewBoxPoint(
        {x: 11, y: 21},
        {...rect, width: 300, height: 150},
        viewBox
      )
    ).toEqual({x: 101.333, y: 51.333})
  })

  test('ignores clicks outside the viewBox or on an unsized element', () => {
    expect(
      toViewBoxPoint({x: 60, y: 25}, {...rect, height: 200}, viewBox)
    ).toBeNull()
    expect(toViewBoxPoint({x: 9, y: 45}, rect, viewBox)).toBeNull()
    expect(
      toViewBoxPoint({x: 60, y: 45}, {...rect, width: 0}, viewBox)
    ).toBeNull()
  })
})

describe('calibrationProblems', () => {
  const points = (...labels: string[]) => labels.map((label) => ({label}))

  test('requires at least three points', () => {
    expect(calibrationProblems(points())).toEqual(['Reikia dar taškų: 3.'])
    expect(calibrationProblems(points('a', 'b'))).toEqual([
      'Reikia dar taškų: 1.',
    ])
  })

  test('requires a description for every point', () => {
    expect(calibrationProblems(points('a', ' ', ''))).toEqual([
      'Taškų be aprašymo: 2.',
    ])
    expect(calibrationProblems(points('a', 'b', 'c'))).toEqual([])
  })
})
