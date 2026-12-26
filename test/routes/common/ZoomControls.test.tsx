import {afterEach, describe, expect, mock, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'

const container = document.createElement('div')
let root: Root

async function render(canZoomIn = true, canZoomOut = true) {
  const actions = {
    zoomIn: mock(() => {}),
    zoomOut: mock(() => {}),
    resetZoom: mock(() => {}),
  }
  root = createRoot(container)
  await act(async () =>
    root.render(
      <ZoomControls
        zoom={1.4}
        canZoomIn={canZoomIn}
        canZoomOut={canZoomOut}
        {...actions}
      />
    )
  )
  return actions
}

const button = (label: string) =>
  container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!

afterEach(async () => {
  await act(async () => root.unmount())
})

describe('ZoomControls', () => {
  test('shows the -, 100% and + buttons with the current zoom', async () => {
    await render()

    expect(
      Array.from(container.querySelectorAll('button'), (b) => b.textContent)
    ).toEqual(['-', '100%', '+'])
    expect(container.querySelector('.zoom__value')?.textContent).toBe('140%')
  })

  test('calls the matching action for each button', async () => {
    const {zoomIn, zoomOut, resetZoom} = await render()

    for (const [label, action] of [
      ['Artinti', zoomIn],
      ['Tolinti', zoomOut],
      ['Atstatyti mastelį', resetZoom],
    ] as const) {
      await act(async () => button(label).click())
      expect(action).toHaveBeenCalledTimes(1)
    }
  })

  test('disables a direction which cannot be zoomed', async () => {
    await render(false, true)
    expect(button('Artinti').disabled).toBe(true)
    expect(button('Tolinti').disabled).toBe(false)
    await act(async () => root.unmount())

    await render(true, false)
    expect(button('Artinti').disabled).toBe(false)
    expect(button('Tolinti').disabled).toBe(true)
  })
})
