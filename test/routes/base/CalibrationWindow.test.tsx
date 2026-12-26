import {describe, expect, test} from 'bun:test'
import {renderToStaticMarkup} from 'react-dom/server'
import {CalibrationWindow} from 'src/routes/base/CalibrationWindow.tsx'

describe('CalibrationWindow', () => {
  test('shows its heading', () => {
    expect(renderToStaticMarkup(<CalibrationWindow />)).toBe(
      '<h2>Kalibravimas</h2>'
    )
  })
})
