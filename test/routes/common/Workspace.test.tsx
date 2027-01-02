import {describe, expect, test} from 'bun:test'
import {renderToStaticMarkup} from 'react-dom/server'
import {Workspace} from 'src/routes/common/Workspace.tsx'

describe('Workspace', () => {
  test('puts the side panel next to a canvas', () => {
    const container = document.createElement('div')
    container.innerHTML = renderToStaticMarkup(
      <Workspace
        label="Sritis"
        rail={<p>Šonas</p>}
        controls={<button type="button">Valdiklis</button>}
      >
        <img alt="Drobė" />
      </Workspace>
    )
    const find = (selector: string) => container.querySelector(selector)

    expect(find('section')?.getAttribute('aria-label')).toBe('Sritis')
    expect(find('.workspace__rail')?.textContent).toBe('Šonas')
    expect(find('.workspace__controls button')?.textContent).toBe('Valdiklis')
    expect(find('.workspace__canvas.zoom__viewport img')).not.toBeNull()
  })
})
