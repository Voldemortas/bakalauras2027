import {describe, expect, test} from 'bun:test'
import {escapeXml, safeSvgColor, safeSvgId} from 'src/routes/common/svg.ts'

describe('svg utils', () => {
  test('escapeXml escapes special chars', () => {
    expect(escapeXml(`a&<>"'`)).toBe('a&amp;&lt;&gt;&quot;&#39;')
  })

  test('safeSvgId replaces unsafe chars', () => {
    expect(safeSvgId('a-b_c 1.2')).toBe('a-b_c_1_2')
  })

  test('safeSvgColor allows hex and falls back', () => {
    expect(safeSvgColor('#abc')).toBe('#abc')
    expect(safeSvgColor('#aabbccdd')).toBe('#aabbccdd')
    expect(safeSvgColor('red')).toBe('#ccc')
    expect(safeSvgColor('url(#x)')).toBe('#ccc')
  })
})
