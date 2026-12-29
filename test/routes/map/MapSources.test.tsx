import {describe, expect, test} from 'bun:test'
import {renderToStaticMarkup} from 'react-dom/server'
import {MapSources} from 'src/routes/map/MapSources.tsx'

const render = (source: string) => {
  const container = document.createElement('div')
  container.innerHTML = renderToStaticMarkup(<MapSources source={source} />)
  return container
}
const links = (source: string) =>
  Array.from(render(source).querySelectorAll('a'), (a) => [
    a.textContent,
    a.getAttribute('href'),
  ])

describe('MapSources', () => {
  test('shows nothing without sources', () => {
    expect(render('').innerHTML).toBe('')
  })

  test('breaks the lines', () => {
    for (const newline of ['\n', '\r\n']) {
      const box = render(['Atlasas', '', 'Archyvas'].join(newline))

      expect(box.querySelector('p')?.innerHTML).toBe('Atlasas<br><br>Archyvas')
    }
  })

  test('links the urls, keeping the surrounding text', () => {
    const source =
      'Žr. https://example.com/a?b=1&c=2#d, taip pat HTTP://example.org.'

    expect(links(source)).toEqual([
      ['https://example.com/a?b=1&c=2#d', 'https://example.com/a?b=1&c=2#d'],
      ['HTTP://example.org', 'HTTP://example.org'],
    ])
    expect(render(source).querySelector('p')?.textContent).toBe(source)
  })

  test('adds a protocol to a www address', () => {
    expect(links('www.lki.lt')).toEqual([['www.lki.lt', 'https://www.lki.lt']])
  })

  test('keeps the brackets of a url but not those around it', () => {
    expect(links('(https://example.com/a)')).toEqual([
      ['https://example.com/a', 'https://example.com/a'],
    ])
    expect(links('https://example.com/a_(b).')).toEqual([
      ['https://example.com/a_(b)', 'https://example.com/a_(b)'],
    ])
  })

  test('opens links in a new tab', () => {
    const link = render('https://example.com').querySelector('a')!

    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  test('links nothing but web addresses and renders no html', () => {
    const box = render('javascript:alert(1) <img src=x>')

    expect(box.querySelector('a')).toBeNull()
    expect(box.querySelector('img')).toBeNull()
  })
})
