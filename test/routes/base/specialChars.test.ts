import {describe, expect, test} from 'bun:test'
import {
  displayedChar,
  insertedChar,
  splitChars,
} from 'src/routes/base/specialChars.ts'

describe('special characters', () => {
  test('are separated by whitespace', () => {
    expect(splitChars(' ◌̀  æ , ')).toEqual(['◌̀', 'æ', ','])
    expect(splitChars('')).toEqual([])
  })

  test('shows combining characters on a dotted circle', () => {
    expect(displayedChar('\u0300')).toBe('◌\u0300')
    expect(displayedChar('◌\u0300')).toBe('◌\u0300')
    expect(displayedChar('æ')).toBe('æ')
  })

  test('inserts without the dotted circle', () => {
    expect(insertedChar('◌\u0300')).toBe('\u0300')
    expect(insertedChar('◌')).toBe('◌')
    expect(insertedChar('æ')).toBe('æ')
  })
})
