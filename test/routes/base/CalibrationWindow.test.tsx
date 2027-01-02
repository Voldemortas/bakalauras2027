import {stepBeside} from '../../stepBeside.ts'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  mock,
  spyOn,
  test,
} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import BaseNew from 'src/routes/base/BaseNew.tsx'
import {SVG_URL_DELAY_MS} from 'src/routes/base/useBaseForm.tsx'
import * as useZoomModule from 'src/routes/common/useZoom.ts'

const URL_A = 'https://example.com/a.svg'
const URL_B = 'https://example.com/b.svg'
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200"/>`
const UNSIZED_SVG = `<svg xmlns="http://www.w3.org/2000/svg"/>`

let container: HTMLDivElement
let root: Root

async function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set
  await act(async () => {
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', {bubbles: true}))
  })
}

const click = (text: string) =>
  act(async () => {
    Array.from(container.querySelectorAll('button'))
      .find((b) => b.textContent === text)
      ?.click()
  })

async function loadSvg(url: string) {
  await click('Šaltinis')
  await type(container.querySelector('input[type="url"]')!, url)
  await act(async () => {
    jest.advanceTimersByTime(SVG_URL_DELAY_MS)
  })
  await click('Kalibravimas')
}

const canvas = () => container.querySelector('.base-calibration__canvas')

async function clickCanvas(clientX: number, clientY: number, detail = 1) {
  const element = canvas()!
  element.getBoundingClientRect = () =>
    ({left: 0, top: 0, width: 200, height: 100}) as DOMRect
  await act(async () => {
    element.dispatchEvent(
      new MouseEvent('click', {bubbles: true, clientX, clientY, detail})
    )
  })
}

const inputs = () =>
  Array.from(
    container.querySelectorAll<HTMLInputElement>('.point-list__item input')
  )
const markers = () =>
  Array.from(container.querySelectorAll('.base-marker'), (m) => [
    m.querySelector('circle')?.getAttribute('cx'),
    m.querySelector('circle')?.getAttribute('cy'),
    m.querySelector('text')?.textContent,
  ])
const status = () =>
  container.querySelector('.base__content [role="status"]')?.textContent

let zoom: ReturnType<typeof useZoomModule.useZoom>

function mockUseZoom() {
  zoom = {
    zoom: 1,
    viewportRef: {current: null},
    canZoomIn: true,
    canZoomOut: true,
    zoomIn: mock(() => {}),
    zoomOut: mock(() => {}),
    resetZoom: mock(() => {}),
  }
  spyOn(useZoomModule, 'useZoom').mockImplementation(() => zoom)
}

beforeEach(async () => {
  mockUseZoom()
  jest.useFakeTimers()
  spyOn(globalThis, 'fetch').mockImplementation(((url: string) =>
    Promise.resolve(
      new Response(url.includes('unsized') ? UNSIZED_SVG : SVG)
    )) as unknown as typeof fetch)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root.render(<BaseNew />)
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
  jest.useRealTimers()
})

describe('CalibrationWindow', () => {
  const disabledSteps = () =>
    Array.from(container.querySelectorAll('.step-bar__steps button'), (b) =>
      (b as HTMLButtonElement).disabled ? b.textContent : null
    ).filter(Boolean)
  const LATER_STEPS = ['Kalibravimas', 'Peržiūra', 'Legenda', 'Išsaugojimas']

  test('cannot be left forwards without an svg', async () => {
    expect(disabledSteps()).toEqual(LATER_STEPS)
    await act(async () => stepBeside(container, 1).click())
    expect(container.querySelector('section')?.getAttribute('aria-label')).toBe(
      'Šaltinis'
    )

    await loadSvg(URL_A)
    expect(disabledSteps()).toEqual([])
    expect(container.querySelector('section')?.getAttribute('aria-label')).toBe(
      'Kalibravimas'
    )
  })

  test('cannot be opened for an svg without a size', async () => {
    await loadSvg('https://example.com/unsized.svg')

    expect(disabledSteps()).toEqual(LATER_STEPS)
    expect(container.querySelector('section')?.getAttribute('aria-label')).toBe(
      'Šaltinis'
    )
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'viewBox'
    )
  })

  test('explains which points to choose', async () => {
    await loadSvg(URL_A)
    const help = container.querySelector<HTMLDetailsElement>('details')!

    expect(help.open).toBe(true)
    expect(help.querySelector('summary')?.textContent).toBe('Pagalba')
    expect(help.textContent).toContain('bent 3 taškus')
    expect(help.textContent).toContain('trijų valstybių sienų sankirtą')
    expect(help.textContent).toContain('miestą')
  })

  test('keeps the points beside the map', async () => {
    await loadSvg(URL_A)
    await clickCanvas(10, 10)

    expect(
      container.querySelector('.workspace__rail .point-list__item input')
    ).not.toBeNull()
    expect(
      container.querySelector('.workspace__canvas .base-calibration__canvas')
    ).not.toBeNull()
  })

  test('shows the svg in its own coordinates', async () => {
    await loadSvg(URL_A)

    expect(canvas()?.getAttribute('viewBox')).toBe('0 0 400 200')
    const image = canvas()?.querySelector('image')
    expect(image?.getAttribute('href')).toBe(URL_A)
    expect(image?.getAttribute('width')).toBe('400')
    expect(image?.getAttribute('height')).toBe('200')
  })

  const radius = () =>
    Number(container.querySelector('circle')?.getAttribute('r'))

  test('sizes the svg by the zoom', async () => {
    zoom.zoom = 2
    await loadSvg(URL_A)

    const {width, height} = (canvas() as SVGSVGElement).style
    expect([width, height]).toEqual(['200%', '200%'])
  })

  test('keeps the markers the same size on screen while zoomed', async () => {
    await loadSvg(URL_A)
    await clickCanvas(50, 25)
    const unzoomed = radius()

    zoom.zoom = 2
    await act(async () => stepBeside(container, 1).click())
    await act(async () => stepBeside(container, -1).click())

    expect(radius()).toBeCloseTo(unzoomed / 2)
  })

  test('connects the zoom controls and the viewport', async () => {
    await loadSvg(URL_A)

    await click('+')
    await click('-')
    await click('100%')

    expect(zoom.zoomIn).toHaveBeenCalledTimes(1)
    expect(zoom.zoomOut).toHaveBeenCalledTimes(1)
    expect(zoom.resetZoom).toHaveBeenCalledTimes(1)
    expect(zoom.viewportRef.current?.contains(canvas())).toBe(true)
  })

  test('sets a point by clicking and describes it', async () => {
    await loadSvg(URL_A)
    await clickCanvas(50, 25)

    expect(markers()).toEqual([['100', '50', '1']])
    expect(document.activeElement).toBe(inputs()[0]!)

    await type(inputs()[0]!, 'Nida')
    expect(inputs()[0]?.value).toBe('Nida')
    expect(container.querySelector('title')?.textContent).toBe('Nida')
  })

  test('focuses a clicked marker instead of adding a point over it', async () => {
    await loadSvg(URL_A)
    await clickCanvas(10, 10)
    await clickCanvas(20, 20)

    await act(async () => {
      container
        .querySelector('.base-marker circle')!
        .dispatchEvent(new MouseEvent('click', {bubbles: true}))
    })

    expect(inputs()).toHaveLength(2)
    expect(document.activeElement).toBe(inputs()[0]!)
  })

  test('adds one point for a double click and keeps the focus', async () => {
    await loadSvg(URL_A)
    await clickCanvas(10, 10)
    await clickCanvas(11, 11, 2)

    expect(inputs()).toHaveLength(1)

    const mouseDown = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    })
    canvas()!.dispatchEvent(mouseDown)
    expect(mouseDown.defaultPrevented).toBe(true)
  })

  test('edits and removes points', async () => {
    await loadSvg(URL_A)
    await clickCanvas(10, 10)
    await clickCanvas(20, 20)
    await type(inputs()[0]!, 'Pirmas')
    await type(inputs()[1]!, 'Antras')
    await type(inputs()[0]!, 'Kitas')

    await act(async () => {
      container
        .querySelector<HTMLButtonElement>('[aria-label="Šalinti 1 tašką"]')!
        .click()
    })

    expect(inputs().map((i) => i.value)).toEqual(['Antras'])
    expect(markers()).toEqual([['40', '40', '1']])
  })

  test('says what is missing until three points are described', async () => {
    await loadSvg(URL_A)
    expect(status()).toBe('Reikia dar taškų: 3.')

    for (const x of [10, 20, 30]) await clickCanvas(x, 10)
    expect(status()).toBe('Taškų be aprašymo: 3.')

    for (const input of inputs()) await type(input, 'Taškas')
    expect(status()).toBe('Taškų pakanka.')
  })

  test('keeps the points between windows', async () => {
    await loadSvg(URL_A)
    await clickCanvas(10, 10)
    await type(inputs()[0]!, 'Nida')
    await act(async () => stepBeside(container, 1).click())
    await act(async () => stepBeside(container, -1).click())

    expect(inputs().map((i) => i.value)).toEqual(['Nida'])
  })

  test('drops the points only once another svg gets its own', async () => {
    await loadSvg(URL_A)
    await clickCanvas(10, 10)

    await loadSvg(URL_B)
    expect(inputs()).toEqual([])
    await loadSvg(URL_A)
    expect(inputs()).toHaveLength(1)

    await loadSvg(URL_B)
    await clickCanvas(20, 20)
    await loadSvg(URL_A)
    expect(inputs()).toEqual([])
  })
})
