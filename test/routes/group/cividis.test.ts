import {expect, test} from 'bun:test'
import getCividisValue from 'src/routes/group/cividis.ts'

test('goes from dark blue to yellow', () => {
  expect(getCividisValue(0)).toBe('#00204d')
  expect(getCividisValue(1)).toBe('#ffea46')
})

test('has a step for each of 256 values', () => {
  expect(getCividisValue(1 / 255)).toBe('#00214e')
  expect(getCividisValue(113 / 255)).toBe('#707173')
  expect(getCividisValue(254 / 255)).toBe('#ffe944')
})

test('takes the nearest step', () => {
  expect(getCividisValue(1.4 / 255)).toBe('#00214e')
  expect(getCividisValue(1.6 / 255)).toBe('#002250')
})

test('refuses a scale outside 0 and 1', () => {
  expect(() => getCividisValue(-0.1)).toThrow('Scale must be between 0 and 1')
  expect(() => getCividisValue(1.1)).toThrow('Scale must be between 0 and 1')
})
