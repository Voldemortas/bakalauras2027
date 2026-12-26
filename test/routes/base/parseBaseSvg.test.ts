import {describe, expect, test} from 'bun:test'
import {
  findRegions,
  findShapes,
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
      {id: 'a', name: 'A', d: '', transform: ''},
      {id: '', name: '', d: '', transform: ''},
    ])
  })

  test('returns the outline of a path with all of its transforms', () => {
    expect(
      parseSvg(
        svg(
          '<g transform="translate(1 2)"><g><g transform="scale(2)">' +
            '<path id="a" d="M0 0h1" transform="rotate(3)"/></g></g></g>'
        )
      )?.paths[0]
    ).toEqual({
      id: 'a',
      name: '',
      d: 'M0 0h1',
      transform: 'translate(1 2) scale(2) rotate(3)',
    })
  })

  test('reads the fill rule of a path, also an inherited one', () => {
    const ruleOf = (body: string) => parseSvg(svg(body))?.paths[0]?.fillRule

    expect(ruleOf('<path fill-rule="evenodd"/>')).toBe('evenodd')
    expect(ruleOf('<path style="fill:red; fill-rule: evenodd"/>')).toBe(
      'evenodd'
    )
    expect(ruleOf('<g fill-rule="evenodd"><g><path/></g></g>')).toBe('evenodd')
    expect(
      ruleOf('<path fill-rule="evenodd" style="fill-rule:nonzero"/>')
    ).toBe('nonzero')
    expect(
      ruleOf('<g fill-rule="evenodd"><path fill-rule="inherit"/></g>')
    ).toBe('evenodd')
    expect(ruleOf('<path/>')).toBeUndefined()
  })

  test('has no outline for paths inside a nested svg', () => {
    expect(
      parseSvg(svg('<svg x="5"><g><path id="a" d="M0 0"/></g></svg>'))?.paths[0]
        ?.d
    ).toBe('')
  })

  test('has no outline for paths which are never drawn', () => {
    for (const tag of [
      'defs',
      'clipPath',
      'mask',
      'pattern',
      'symbol',
      'marker',
    ]) {
      expect(
        parseSvg(svg(`<${tag}><g><path id="a" d="M0 0"/></g></${tag}>`))
          ?.paths[0]?.d
      ).toBe('')
    }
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

const path = (id: string, name = '', d = '') => ({
  id,
  name,
  d,
  transform: '',
})

describe('findShapes', () => {
  test('returns every drawn path of a region with its code, in svg order', () => {
    expect(
      findShapes(
        [
          path('kp-1', '', 'M1'),
          path('river', '', 'M2'),
          path('kp-2', '', 'M3'),
          path('kp-1', '', 'M4'),
          path('kp-3'),
        ],
        /kp-(\d+)/
      )
    ).toEqual([
      {code: '1', d: 'M1', transform: ''},
      {code: '2', d: 'M3', transform: ''},
      {code: '1', d: 'M4', transform: ''},
    ])
  })
})

describe('findRegions', () => {
  const regex = /kp-region-(\d+\w*)/

  test('uses the first group as the code and data-name as the name', () => {
    expect(
      findRegions(
        [
          path('kp-region-1', ' Pirmas '),
          path('kp-region-2a'),
          path('river', 'Nemunas'),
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
          path('kp-region-1'),
          path('x-kp-region-1', 'Vardas'),
          path('y-kp-region-1', 'Kitas'),
        ],
        regex
      )
    ).toEqual([{code: '1', name: 'Vardas'}])
  })

  test('ignores matches without a captured code', () => {
    const paths = [path('kp-region-1')]
    expect(findRegions(paths, /kp-region/)).toEqual([])
    expect(findRegions(paths, /kp-(x*)region/)).toEqual([])
  })
})
