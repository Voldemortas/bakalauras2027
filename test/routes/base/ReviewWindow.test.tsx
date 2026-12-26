import {describe, expect, test} from 'bun:test'
import {renderToStaticMarkup} from 'react-dom/server'
import {ReviewWindow} from 'src/routes/base/ReviewWindow.tsx'

describe('ReviewWindow', () => {
  test('shows its heading', () => {
    expect(renderToStaticMarkup(<ReviewWindow />)).toBe('<h2>Peržiūra</h2>')
  })
})
