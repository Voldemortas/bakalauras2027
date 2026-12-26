import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {useZoom} from 'src/routes/common/useZoom.ts'

let root: Root
let container: HTMLDivElement
let zoom: ReturnType<typeof useZoom>

function Probe({withViewport}: {withViewport: boolean}) {
  zoom = useZoom()
  return withViewport ? <div ref={zoom.viewportRef} /> : null
}

const render = (withViewport = true) =>
  act(async () => root.render(<Probe withViewport={withViewport} />))

async function run(action: 'zoomIn' | 'zoomOut' | 'resetZoom', times = 1) {
  for (let i = 0; i < times; i++) {
    await act(async () => zoom[action]())
  }
}

function sizedViewport() {
  const viewport = container.querySelector('div')!
  Object.defineProperties(viewport, {
    clientWidth: {value: 200},
    clientHeight: {value: 100},
  })
  viewport.scrollLeft = 100
  viewport.scrollTop = 50
  return viewport
}

beforeEach(() => {
  container = document.createElement('div')
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
})

describe('useZoom', () => {
  test('starts at full size with both directions available', async () => {
    await render()

    expect(zoom.zoom).toBe(1)
    expect(zoom.canZoomIn).toBe(true)
    expect(zoom.canZoomOut).toBe(true)
  })

  test('zooms in exact steps and resets', async () => {
    await render()

    await run('zoomIn', 3)
    expect(zoom.zoom).toBe(1.6)

    await run('zoomOut')
    expect(zoom.zoom).toBe(1.4)

    await run('resetZoom')
    expect(zoom.zoom).toBe(1)
  })

  test('stops at the limits', async () => {
    await render()

    await run('zoomOut', 10)
    expect(zoom.zoom).toBe(0.2)
    expect(zoom.canZoomOut).toBe(false)

    await run('zoomIn', 60)
    expect(zoom.zoom).toBe(10)
    expect(zoom.canZoomIn).toBe(false)
  })

  test('keeps the middle of the viewport in place both ways', async () => {
    await render()
    const viewport = sizedViewport()

    await run('zoomIn')
    expect(viewport.scrollLeft).toBeCloseTo(140)
    expect(viewport.scrollTop).toBeCloseTo(70)

    await run('resetZoom')
    expect(viewport.scrollLeft).toBeCloseTo(100)
    expect(viewport.scrollTop).toBeCloseTo(50)
  })

  test('zooms without a viewport', async () => {
    await render(false)

    await run('zoomIn')

    expect(zoom.zoom).toBe(1.2)
  })
})
