import {describe, expect, test} from 'bun:test'
import {renderToStaticMarkup} from 'react-dom/server'
import {renderMarkup} from 'src/routes/map/markup.tsx'

const html = (text: string) => renderToStaticMarkup(<>{renderMarkup(text)}</>)

describe('renderMarkup', () => {
  test.each([
    ['**a**', '<strong>a</strong>'],
    ['//a//', '<em>a</em>'],
    ['__a__', '<u>a</u>'],
    ['^^a^^', '<sup>a</sup>'],
    [',,a,,', '<sub>a</sub>'],
    [
      'x **b //i// b** y ,,2,,',
      'x <strong>b <em>i</em> b</strong> y <sub>2</sub>',
    ],
  ])('formats %s', (text, expected) => {
    expect(html(text)).toBe(expected)
  })

  test.each(['a ** b', 'http://a.lt http://b.lt', '****', 'a, b'])(
    'leaves %s as it is',
    (text) => {
      expect(html(text)).toBe(text)
    }
  )

  test('never treats text as HTML', () => {
    expect(html('**<b>**')).toBe('<strong>&lt;b&gt;</strong>')
  })
})
