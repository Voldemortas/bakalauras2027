import {describe, expect, test} from 'bun:test'
import {
  findRegions,
  isSvgUrl,
  parseRegex,
  parseSvg,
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

describe('parseSvg', () => {
  test('returns ids and names of nested paths', () => {
    expect(
      parseSvg(svg('<g><path id="a" data-name="A"/></g><path/><rect id="r"/>'))
        ?.paths
    ).toEqual([
      {id: 'a', name: 'A'},
      {id: '', name: ''},
    ])
  })

  test('rejects anything that is not a well formed svg', () => {
    expect(parseSvg('not xml')).toBeNull()
    expect(parseSvg('<html></html>')).toBeNull()
    expect(parseSvg('<svg><path></svg>')).toBeNull()
    expect(parseSvg('<svg><path id="a"/></svg>')).toBeNull()
    expect(
      parseSvg('<svg xmlns="http://example.com"><path id="a"/></svg>')
    ).toBeNull()
  })
})

describe('parseSvg viewBox', () => {
  const viewBoxOf = (attributes: string) =>
    parseSvg(`<svg xmlns="http://www.w3.org/2000/svg" ${attributes}/>`)?.viewBox

  test('reads the viewBox, preferring it over width and height', () => {
    expect(viewBoxOf('viewBox=" -10, 5 200 100.5 " width="1"')).toEqual({
      x: -10,
      y: 5,
      width: 200,
      height: 100.5,
    })
  })

  test('falls back to unitless or pixel width and height', () => {
    expect(viewBoxOf('width="300px" height="150"')).toEqual({
      x: 0,
      y: 0,
      width: 300,
      height: 150,
    })
  })

  test('is null when the size cannot be known', () => {
    for (const attributes of [
      '',
      'width="100%" height="100%"',
      'width="10mm" height="10mm"',
      'width="10"',
      'width="0" height="10"',
      'viewBox="0 0 10"',
      'viewBox="0 0 -10 10"',
      'viewBox="a b c d"',
    ]) {
      expect(viewBoxOf(attributes)).toBeNull()
    }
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
