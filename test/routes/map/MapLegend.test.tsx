import {describe, expect, test} from 'bun:test'
import {renderToStaticMarkup} from 'react-dom/server'
import {MapLegend} from 'src/routes/map/MapLegend.tsx'

const viewBox = {x: 0, y: 0, width: 500, height: 250}
const legends = [
  {id: 'a', label: '**Vienas**', color: '#ff0000'},
  {id: 'b', label: '', color: '#00ff00'},
]

function render(props: Partial<Parameters<typeof MapLegend>[0]> = {}) {
  const container = document.createElement('div')
  container.innerHTML = renderToStaticMarkup(
    <svg>
      <MapLegend
        title="//Tarmės//"
        legends={legends}
        area={null}
        viewBox={viewBox}
        {...props}
      />
    </svg>
  )
  return container.querySelector('foreignObject')
}

describe('MapLegend', () => {
  test('fills the whole map by default', () => {
    const box = render()!

    expect(box.getAttribute('transform')).toBe('translate(0 0) scale(0.5)')
    expect(box.getAttribute('width')).toBe('1000')
    expect(box.getAttribute('height')).toBe('500')
  })

  test('is placed in the area of the base', () => {
    const box = render({
      area: [
        {x: 100, y: 50},
        {x: 300, y: 150},
      ],
    })!

    expect(box.getAttribute('transform')).toBe('translate(100 50) scale(0.5)')
    expect(box.getAttribute('width')).toBe('400')
    expect(box.getAttribute('height')).toBe('200')
  })

  test('has a larger wrapping title and fills columns one by one', () => {
    const box = render()!
    const title = box.querySelector('h3')!
    const list = box.querySelector('ul')!

    expect(title.innerHTML).toBe('<em>Tarmės</em>')
    expect(parseFloat(title.style.fontSize)).toBeGreaterThan(
      parseFloat(list.style.fontSize)
    )
    expect(title.style.overflowWrap).toBe('anywhere')
    expect(list.style.flexDirection).toBe('column')
    expect(list.style.flexWrap).toBe('wrap')
    expect(
      Array.from(list.querySelectorAll('li'), (item) => item.textContent)
    ).toEqual(['Vienas', '—'])
    expect(list.querySelector('strong')?.textContent).toBe('Vienas')
  })

  test('outlines the legend area', () => {
    const outline = render({
      area: [
        {x: 100, y: 50},
        {x: 300, y: 150},
      ],
    })!.parentElement!.querySelector('rect')!

    expect(
      ['x', 'y', 'width', 'height', 'fill', 'stroke'].map((name) =>
        outline.getAttribute(name)
      )
    ).toEqual(['100', '50', '200', '100', 'none', '#333'])
  })

  test('has a default title and is absent without values', () => {
    expect(render({title: ''})!.querySelector('h3')?.textContent).toBe(
      'Legenda'
    )
    expect(render({legends: []})).toBeNull()
  })
})
