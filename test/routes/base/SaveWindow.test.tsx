import {describe, expect, test} from 'bun:test'
import {renderToStaticMarkup} from 'react-dom/server'
import {SaveWindow} from 'src/routes/base/SaveWindow.tsx'

describe('SaveWindow', () => {
  test('shows its heading', () => {
    expect(renderToStaticMarkup(<SaveWindow />)).toBe('<h2>Išsaugojimas</h2>')
  })
})
