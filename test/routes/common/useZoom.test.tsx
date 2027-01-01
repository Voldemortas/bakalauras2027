import {afterEach, beforeEach, describe, expect, mock, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {useZoom} from 'src/routes/common/useZoom.ts'

let root: Root
let container: HTMLDivElement
let zoom: ReturnType<typeof useZoom>
const onClick = mock(() => {})

type Props = {
  canPan?: boolean
  isEmpty?: boolean
  isDetached?: boolean
  source?: string
}

function Probe({canPan, isEmpty, isDetached, source}: Props) {
  zoom = useZoom({canPan, source})
  if (isDetached) return null
  return (
    <div ref={zoom.viewportRef}>
      {isEmpty ? <p>Įkeliama…</p> : <svg onClick={onClick} />}
    </div>
  )
}

function Marked() {
  const {viewportRef} = useZoom()
  return (
    <div ref={viewportRef}>
      <div data-map="">
        <svg />
      </div>
    </div>
  )
}

const render = (props: Props = {}) =>
  act(async () => root.render(<Probe {...props} />))

const viewport = () => container.querySelector('div')!
const map = () => container.querySelector('svg')!

const offset = (element: SVGElement = map()) => {
  const [x = 0, y = 0] = element.style.translate.split(' ').map(parseFloat)
  return {x: x || 0, y: y || 0}
}

function layout() {
  viewport().getBoundingClientRect = () =>
    ({left: 0, top: 0, width: 200, height: 100}) as DOMRect
  Object.defineProperty(viewport(), 'offsetHeight', {
    configurable: true,
    value: 100,
  })
  map().getBoundingClientRect = () =>
    ({
      left: offset().x,
      top: offset().y,
      width: 400 * zoom.zoom,
      height: 200 * zoom.zoom,
    }) as DOMRect
}

async function wheel(init: WheelEventInit, target: Element = viewport()) {
  const event = new WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    ...init,
  })
  Object.defineProperties(event, {
    clientX: {value: init.clientX ?? 0},
    clientY: {value: init.clientY ?? 0},
  })
  await act(async () => {
    target.dispatchEvent(event)
  })
  return event
}

const pointer = (
  type: string,
  target: EventTarget,
  x: number,
  y: number,
  init: PointerEventInit = {}
) =>
  act(async () => {
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        clientX: x,
        clientY: y,
        ...init,
      })
    )
  })

const click = () =>
  act(async () => {
    map().dispatchEvent(new MouseEvent('click', {bubbles: true}))
  })

beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  onClick.mockClear()
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
})

async function run(action: 'zoomIn' | 'zoomOut' | 'resetZoom', times = 1) {
  for (let i = 0; i < times; i++) {
    await act(async () => zoom[action]())
  }
}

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

  test('zooms without a viewport', async () => {
    await render({isDetached: true})

    await run('zoomIn')

    expect(zoom.zoom).toBe(1.2)
  })
})

describe('useZoom wheel', () => {
  test('zooms in and out without scrolling the page', async () => {
    await render()

    const event = await wheel({deltaY: -100}, map())
    expect(zoom.zoom).toBeGreaterThan(1)
    expect(event.defaultPrevented).toBe(true)

    await wheel({deltaY: 100})
    expect(zoom.zoom).toBeCloseTo(1)
  })

  test('keeps the point under the cursor in place', async () => {
    await render()
    layout()

    await wheel({deltaY: -100, clientX: 60, clientY: 30})

    expect(offset().x).toBeCloseTo(60 - 60 * zoom.zoom)
    expect(offset().y).toBeCloseTo(30 - 30 * zoom.zoom)
  })

  test('does so when zoomed out too, without shrinking the frame', async () => {
    await render()
    layout()

    await wheel({deltaY: 300, clientX: 60, clientY: 30})

    expect(zoom.zoom).toBeLessThan(1)
    expect(offset().x).toBeCloseTo(60 - 60 * zoom.zoom)
    expect(offset().y).toBeCloseTo(30 - 30 * zoom.zoom)
    expect(viewport().style.minHeight).toBe('100px')
    expect(viewport().style.maxHeight).toBe('100px')
  })

  test('counts line deltas as more than pixel deltas', async () => {
    await render()

    await wheel({deltaY: -3, deltaMode: WheelEvent.DOM_DELTA_LINE})

    expect(zoom.zoom).toBeGreaterThan(1.05)
  })

  test('stops at the limits and still holds the page', async () => {
    await render()

    await wheel({deltaY: -100000})
    expect(zoom.zoom).toBe(10)
    const event = await wheel({deltaY: -100})
    expect(event.defaultPrevented).toBe(true)

    await wheel({deltaY: 100000})
    expect(zoom.zoom).toBe(0.2)
  })

  test('buttons keep the middle in place', async () => {
    await render()
    layout()

    await act(async () => zoom.zoomIn())
    expect(offset().x).toBeCloseTo(100 - 100 * 1.2)
    expect(offset().y).toBeCloseTo(50 - 50 * 1.2)

    await act(async () => zoom.zoomOut())
    expect(offset().x).toBeCloseTo(0)
    expect(offset().y).toBeCloseTo(0)
  })

  test('leaves sideways scrolling and text alone', async () => {
    await render()
    expect((await wheel({deltaX: 50})).defaultPrevented).toBe(false)

    await render({isEmpty: true})
    expect((await wheel({deltaY: -100})).defaultPrevented).toBe(false)
    expect(zoom.zoom).toBe(1)
  })
})

describe('useZoom drag', () => {
  const drag = async (
    from: [number, number],
    to: [number, number],
    init: PointerEventInit = {},
    end = 'pointerup'
  ) => {
    await pointer('pointerdown', map(), ...from, init)
    await pointer('pointermove', window, ...to)
    await pointer(end, window, ...to)
  }

  test('moves a map which fits the frame, without clicking it', async () => {
    await render()
    layout()

    await pointer('pointerdown', map(), 50, 50)
    await pointer('pointermove', window, 20, 40)
    expect(offset()).toEqual({x: -30, y: -10})
    expect(viewport().dataset.pan).toBe('dragging')

    await pointer('pointerup', window, 20, 40)
    await click()
    expect(onClick).not.toHaveBeenCalled()
    expect(viewport().dataset.pan).toBe('ready')

    await pointer('pointermove', window, 0, 0)
    expect(offset()).toEqual({x: -30, y: -10})
  })

  test('never lets the map leave the frame', async () => {
    await render()
    layout()

    await drag([0, 0], [1000, 1000])
    expect(offset()).toEqual({x: 152, y: 52})

    await drag([1000, 1000], [-1000, -1000])
    expect(offset()).toEqual({x: -352, y: -152})
  })

  test('the 100% button puts the map back', async () => {
    await render()
    layout()

    await drag([50, 50], [20, 20])
    await act(async () => zoom.resetZoom())
    expect(map().style.translate).toBe('')

    await act(async () => zoom.zoomOut())
    await act(async () => zoom.resetZoom())
    expect(map().style.translate).toBe('')
    expect(viewport().style.minHeight).toBe('')
    expect(viewport().style.maxHeight).toBe('')
  })

  test('keeps the place when the map element is replaced', async () => {
    await render()
    layout()
    await drag([50, 50], [20, 40])

    await render({isEmpty: true})
    await render()

    expect(offset()).toEqual({x: -30, y: -10})
  })

  test('a press which hardly moves is still a click', async () => {
    await render()
    layout()

    await drag([50, 50], [52, 51])
    await click()

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(offset()).toEqual({x: 0, y: 0})
  })

  test('the next press clicks again after a drag', async () => {
    await render()
    layout()
    await drag([50, 50], [20, 20], {}, 'pointercancel')

    await drag([50, 50], [50, 50])
    await click()

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  test('pans with the middle button, even when dragging is off', async () => {
    for (const canPan of [true, false]) {
      await render({canPan})
      layout()
      const before = offset()

      await pointer('pointerdown', map(), 50, 50, {button: 1})
      await pointer('pointermove', window, 30, 45)
      expect(offset()).toEqual({x: before.x - 20, y: before.y - 5})
      expect(viewport().dataset.pan).toBe('dragging')

      await pointer('pointerup', window, 30, 45)
      expect(viewport().dataset.pan).toBe(canPan ? 'ready' : undefined)
    }
  })

  test('moves the element marked as the map', async () => {
    await act(async () => root.render(<Marked />))
    const marked = container.querySelector<HTMLElement>('[data-map]')!

    await pointer('pointerdown', marked, 50, 50)
    await pointer('pointermove', window, 20, 40)
    await pointer('pointerup', window, 20, 40)

    expect(marked.style.translate).toBe('-30px -10px')
    expect(map().style.translate).toBeFalsy()
  })

  test('ignores other buttons', async () => {
    await render()
    layout()

    await drag([50, 50], [0, 0], {button: 2})

    expect(offset()).toEqual({x: 0, y: 0})
  })

  test('can be turned off while wheel zoom stays', async () => {
    await render({canPan: false})
    layout()

    await drag([50, 50], [0, 0])
    expect(offset()).toEqual({x: 0, y: 0})
    expect(viewport().dataset.pan).toBeUndefined()

    await wheel({deltaY: -100})
    expect(zoom.zoom).toBeGreaterThan(1)
  })
})

describe('useZoom after changes around the map', () => {
  const drag = async (
    from: [number, number],
    to: [number, number],
    init: PointerEventInit = {}
  ) => {
    await pointer('pointerdown', map(), ...from, init)
    await pointer('pointermove', window, ...to, init)
    await pointer('pointerup', window, ...to, init)
  }

  const resize = () =>
    act(async () => {
      window.dispatchEvent(new Event('resize'))
    })

  test('a wheel past a limit does not undo a later drag', async () => {
    for (const deltaY of [-100000, 100000]) {
      await render()
      layout()
      await wheel({deltaY})
      await wheel({deltaY})
      await drag([50, 50], [20, 40])
      const dragged = offset()

      await render()

      expect(offset()).toEqual(dragged)
      await act(async () => zoom.resetZoom())
    }
  })

  test('buttons at a limit do not undo a later drag', async () => {
    await render()
    layout()
    await wheel({deltaY: -100000})
    await act(async () => zoom.zoomIn())
    await drag([50, 50], [20, 40])
    const dragged = offset()

    await render()

    expect(offset()).toEqual(dragged)
  })

  test('measures the frame again when the window is resized', async () => {
    await render()
    layout()
    await act(async () => zoom.zoomIn())
    Object.defineProperty(viewport(), 'offsetHeight', {
      configurable: true,
      get: () => (zoom.zoom === 1 ? 60 : 900),
    })

    await resize()

    expect(viewport().style.minHeight).toBe('60px')
    expect(viewport().style.maxHeight).toBe('60px')
    expect(zoom.zoom).toBe(1.2)
  })

  test('lets go of the frame on resize at full size', async () => {
    await render()
    layout()
    await act(async () => zoom.zoomIn())
    await act(async () => zoom.zoomOut())

    await resize()

    expect(viewport().style.minHeight).toBe('')
    expect(viewport().style.maxHeight).toBe('')
  })

  test('brings the map back into a frame which got smaller', async () => {
    await render()
    layout()
    await drag([0, 0], [1000, 0])
    viewport().getBoundingClientRect = () =>
      ({left: 0, top: 0, width: 100, height: 100}) as DOMRect

    await resize()

    expect(offset().x).toBe(52)
  })

  test('starts over when another map is shown', async () => {
    await render({source: 'a.svg'})
    layout()
    await act(async () => zoom.zoomIn())
    await drag([50, 50], [20, 40])

    await render({source: 'a.svg'})
    expect(zoom.zoom).toBe(1.2)

    await render({source: 'b.svg'})
    expect(zoom.zoom).toBe(1)
    expect(map().style.translate).toBe('')
    expect(viewport().style.maxHeight).toBe('')
  })
})

describe('useZoom with a letterboxed map', () => {
  function Letterboxed({isImage}: {isImage: boolean}) {
    const {viewportRef} = useZoom()
    return (
      <div ref={viewportRef}>
        {isImage ? <img alt="" /> : <svg viewBox="0 0 10 20" />}
      </div>
    )
  }

  async function dragFarBothWays(isImage: boolean) {
    await act(async () => root.render(<Letterboxed isImage={isImage} />))
    const map = container.querySelector<HTMLElement>('img, svg')!
    if (isImage) {
      Object.defineProperties(map, {
        naturalWidth: {value: 10},
        naturalHeight: {value: 20},
      })
    }
    viewport().getBoundingClientRect = () =>
      ({left: 0, top: 0, width: 400, height: 100}) as DOMRect
    map.getBoundingClientRect = () => {
      const {x, y} = offset(map as unknown as SVGElement)
      return {left: x, top: y, width: 400, height: 100} as DOMRect
    }
    const reached = []
    for (const to of [1000, -1000]) {
      await pointer('pointerdown', map, 0, 0)
      await pointer('pointermove', window, to, 0)
      await pointer('pointerup', window, to, 0)
      reached.push(offset(map as unknown as SVGElement).x)
    }
    return reached
  }

  test('keeps the drawing of an svg in the frame, not just its box', async () => {
    expect(await dragFarBothWays(false)).toEqual([177, -177])
  })

  test('does the same for a picture', async () => {
    expect(await dragFarBothWays(true)).toEqual([177, -177])
  })
})
