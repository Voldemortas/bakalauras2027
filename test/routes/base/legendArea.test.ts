import {describe, expect, test} from 'bun:test'
import {areaRect} from 'src/routes/base/legendArea.ts'

const viewBox = {x: -5, y: 10, width: 100, height: 50}

describe('areaRect', () => {
  test('covers the whole map by default', () => {
    expect(areaRect(null, viewBox)).toEqual(viewBox)
  })

  test('accepts the corners in any order', () => {
    expect(
      areaRect(
        [
          {x: 30, y: 20},
          {x: 10, y: 45},
        ],
        viewBox
      )
    ).toEqual({x: 10, y: 20, width: 20, height: 25})
  })
})
