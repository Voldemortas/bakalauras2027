import {describe, expect, test} from 'bun:test'
import {parseSvg} from 'src/routes/base/parseBaseSvg.ts'
import {readBaseSvg} from 'src/routes/base/readBaseSvg.ts'

const NS = 'xmlns="http://www.w3.org/2000/svg"'

describe('readBaseSvg', () => {
  test.each([
    `<?xml version="1.0"?><!-- a --><svg ${NS} viewBox="0 0 100 50">
      <defs><path id="hidden" d="M9 9"/></defs>
      <g transform="translate(1 2)" fill-rule="evenodd">
        <g style="stroke: red; fill-rule: nonzero">
          <path id="r_1" data-name="Nida" transform="scale(2)" d="M0 0
            h1"/>
        </g>
        <path id="r_2" d="M1 1"/>
      </g>
      <svg><path d="M2 2"/></svg>
      <clipPath><path id="clip" d="M3 3"/></clipPath>
      <path/>
    </svg>`,
    `<svg ${NS} width="200px" height="100"><path id="a" d="M0 0"/></svg>`,
    `<svg ${NS} viewBox="0 0 1"></svg>`,
  ])('reads the same as the browser parser: %#', (source) => {
    expect(readBaseSvg(source)).toEqual(parseSvg(source))
  })

  test('reads elements written with a namespace prefix', () => {
    const source = `<s:svg xmlns:s="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><s:path id="a" d="M0 0"/></s:svg>`

    expect(readBaseSvg(source)).toMatchObject({
      paths: [{id: 'a', d: 'M0 0'}],
      viewBox: {x: 0, y: 0, width: 1, height: 1},
    })
  })

  test.each(['<svg', '<html></html>', '<svg viewBox="0 0 1 1"></svg>'])(
    'is null for %s',
    (source) => {
      expect(readBaseSvg(source)).toBeNull()
    }
  )
})
