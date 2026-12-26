import {describe, expect, test} from 'bun:test'
import {
  findRegions,
  isSvgUrl,
  parseRegex,
  parseSvgPaths,
} from 'src/routes/base/parseBaseSvg.ts'

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`

describe('isSvgUrl', () => {
  test('accepts only absolute http, https and data urls', () => {
    expect(isSvgUrl('http://example.com/a.svg')).toBe(true)
    expect(isSvgUrl('https://example.com/a.svg')).toBe(true)
    expect(isSvgUrl('data:image/svg+xml,%3Csvg%2F%3E')).toBe(true)
    expect(isSvgUrl('data:image/svg+xml;base64,PHN2Zy8+')).toBe(true)
    expect(isSvgUrl('ftp://example.com/a.svg')).toBe(false)
    expect(isSvgUrl('javascript:alert(1)')).toBe(false)
    expect(isSvgUrl('/a.svg')).toBe(false)
    expect(isSvgUrl('https://')).toBe(false)
    expect(isSvgUrl('')).toBe(false)
  })
})

describe('parseRegex', () => {
  test('accepts a pattern with or without slashes', () => {
    for (const source of ['/kp-(\\d+)/', 'kp-(\\d+)']) {
      expect('kp-12'.match(parseRegex(source)!)?.[1]).toBe('12')
    }
  })

  test('keeps flags but drops the stateful ones', () => {
    const regex = parseRegex('/KP-(\\d+)/giy')!
    expect(regex.flags).toBe('i')
    expect('a kp-1'.match(regex)?.[1]).toBe('1')
  })

  test('rejects invalid patterns and flags', () => {
    expect(parseRegex('/(/')).toBeNull()
    expect(parseRegex('(')).toBeNull()
    expect(parseRegex('/a/q')).toBeNull()
  })
})

describe('parseSvgPaths', () => {
  test('returns ids and names of nested paths', () => {
    expect(
      parseSvgPaths(
        svg('<g><path id="a" data-name="A"/></g><path/><rect id="r"/>')
      )
    ).toEqual([
      {id: 'a', name: 'A'},
      {id: '', name: ''},
    ])
  })

  test('rejects anything that is not a well formed svg', () => {
    expect(parseSvgPaths('not xml')).toBeNull()
    expect(parseSvgPaths('<html></html>')).toBeNull()
    expect(parseSvgPaths('<svg><path></svg>')).toBeNull()
    expect(parseSvgPaths('<svg><path id="a"/></svg>')).toBeNull()
    expect(
      parseSvgPaths('<svg xmlns="http://example.com"><path id="a"/></svg>')
    ).toBeNull()
  })
})

describe('findRegions', () => {
  const regex = /kp-region-(\d+\w*)/

  test('uses the first group as the code and data-name as the name', () => {
    expect(
      findRegions(
        [
          {id: 'kp-region-1', name: ' Pirmas '},
          {id: 'kp-region-2a', name: ''},
          {id: 'river', name: 'Nemunas'},
        ],
        regex
      )
    ).toEqual([
      {code: '1', name: 'Pirmas'},
      {code: '2a', name: '2a'},
    ])
  })

  test('merges paths with the same code, taking the first name found', () => {
    expect(
      findRegions(
        [
          {id: 'kp-region-1', name: ''},
          {id: 'x-kp-region-1', name: 'Vardas'},
          {id: 'y-kp-region-1', name: 'Kitas'},
        ],
        regex
      )
    ).toEqual([{code: '1', name: 'Vardas'}])
  })

  test('ignores matches without a captured code', () => {
    const paths = [{id: 'kp-region-1', name: ''}]
    expect(findRegions(paths, /kp-region/)).toEqual([])
    expect(findRegions(paths, /kp-(x*)region/)).toEqual([])
  })
})
