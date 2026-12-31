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
import {renderToStaticMarkup} from 'react-dom/server'
import BaseNew from 'src/routes/base/BaseNew.tsx'
import {parseRegex} from 'src/routes/base/parseBaseSvg.ts'
import {SVG_URL_DELAY_MS, useBaseForm} from 'src/routes/base/useBaseForm.tsx'
import * as useZoomModule from 'src/routes/common/useZoom.ts'

const URL_A = 'https://example.com/a.svg'
const URL_B = 'https://example.com/b.svg'
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
  <path id="kp-region-1" data-name="Pirmas"/>
  <path id="kp-region-1"/>
  <path id="kp-region-2"/>
</svg>`

let container: HTMLDivElement
let root: Root

function respondWith(respond: (url: string) => Response | Promise<Response>) {
  return spyOn(globalThis, 'fetch').mockImplementation(((url: string) =>
    Promise.resolve(respond(url))) as unknown as typeof fetch)
}

async function type(label: string, value: string) {
  const input = Array.from(container.querySelectorAll('label'))
    .find((l) => l.textContent?.includes(label))
    ?.querySelector('input') as HTMLInputElement
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set
  await act(async () => {
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', {bubbles: true}))
  })
}

const typeUrlWithoutPause = (value: string) => type('SVG nuoroda', value)
const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms)
  })
async function typeUrl(value: string) {
  await typeUrlWithoutPause(value)
  await advance(SVG_URL_DELAY_MS)
}
const typeRegex = (value: string) => type('Regionų šablonas', value)
const alerts = () =>
  Array.from(container.querySelectorAll('[role="alert"]')).map(
    (e) => e.textContent
  )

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
  localStorage.clear()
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

describe('SourceWindow', () => {
  test('starts empty without errors, preview or requests', async () => {
    const fetchSpy = respondWith(() => new Response(SVG))
    expect(alerts()).toEqual([])
    expect(container.querySelector('img')).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  test('keeps the fields in the side panel and the preview beside it', async () => {
    respondWith(() => new Response(SVG))
    await typeUrl(URL_A)

    expect(container.querySelectorAll('.workspace__rail input')).toHaveLength(3)
    expect(container.querySelector('.workspace__canvas img')).not.toBeNull()
  })

  test('sizes the preview by the zoom', async () => {
    zoom.zoom = 2
    respondWith(() => new Response(SVG))
    await typeUrl(URL_A)

    const {width, maxHeight} = container.querySelector('img')!.style
    expect([width, maxHeight]).toEqual(['200%', '140vh'])
  })

  test('has zoom controls only while there is a preview', async () => {
    respondWith(() => new Response(SVG))
    const button = (text: string) =>
      Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent === text
      )
    expect(button('+')).toBeUndefined()

    await typeUrl(URL_A)
    for (const text of ['+', '-', '100%']) {
      await act(async () => button(text)!.click())
    }

    expect(zoom.zoomIn).toHaveBeenCalledTimes(1)
    expect(zoom.zoomOut).toHaveBeenCalledTimes(1)
    expect(zoom.resetZoom).toHaveBeenCalledTimes(1)
    expect(
      zoom.viewportRef.current?.contains(container.querySelector('img'))
    ).toBe(true)
  })

  test('describes the expected svg path format', () => {
    const help = container.querySelector('.base-source__help')?.textContent
    expect(help).toContain('<path id="region-12" data-name="Kaunas" />')
    expect(help).toContain('data-name')
    expect(help).toContain('turi regiono kodą')
    expect(help).not.toContain('grupė')
  })

  test('suggests a pattern which matches the example', () => {
    const placeholder = container.querySelector<HTMLInputElement>(
      'input[spellcheck="false"]'
    )!.placeholder

    expect(placeholder).not.toContain('(')
    expect('region-12'.match(parseRegex(placeholder)!)?.[0]).toBe('12')
  })

  test('waits for typing to stop before using the url', async () => {
    const fetchSpy = respondWith(() => new Response(SVG))
    for (const partial of ['h', 'https://e', URL_A]) {
      await typeUrlWithoutPause(partial)
    }
    await advance(SVG_URL_DELAY_MS - 1)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(container.querySelector('img')).toBeNull()
    expect(alerts()).toEqual([])

    await advance(1)
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(fetchSpy.mock.calls[0]?.[0]).toBe(URL_A)
    expect(container.querySelector('img')?.getAttribute('src')).toBe(URL_A)
  })

  test('links regex to a tutorial in a new tab', () => {
    const link = container.querySelector('a')

    expect(link?.textContent).toBe('regex')
    expect(link?.getAttribute('href')).toBe('https://regexone.com/')
    expect(link?.getAttribute('target')).toBe('_blank')
    expect(container.textContent).not.toContain('reguliar')
  })

  test('shows the svg and counts regions, without using localStorage', async () => {
    respondWith(() => new Response(SVG))
    await typeUrl(URL_A)
    await type('Pavadinimas', 'Tarmės')
    await typeRegex('/(?<=kp-region-)\\d+\\w*/')

    expect(container.querySelector('img')?.getAttribute('src')).toBe(URL_A)
    expect(container.textContent).toContain('Rasta regionų: 2')
    expect(alerts()).toEqual([])
    expect(localStorage.length).toBe(0)
  })

  test('reads an svg from a data url', async () => {
    const url = `data:image/svg+xml,${encodeURIComponent(SVG)}`
    await typeUrl(url)
    await typeRegex('(?<=kp-region-)\\d+')
    jest.useRealTimers()
    await act(async () => {
      await Bun.sleep(0)
    })

    expect(alerts()).toEqual([])
    expect(container.querySelector('img')?.getAttribute('src')).toBe(url)
    expect(container.textContent).toContain('Rasta regionų: 2')
  })

  test('shows an invalid url error without fetching', async () => {
    const fetchSpy = respondWith(() => new Response(SVG))
    await typeUrl('not a url')

    expect(alerts()).toEqual(['Neteisinga nuoroda.'])
    expect(container.querySelector('img')).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  test('shows a failed fetch error for a bad status or a rejected request', async () => {
    respondWith((url) =>
      url === URL_A
        ? new Response('', {status: 404})
        : Promise.reject(new TypeError('CORS'))
    )
    for (const url of [URL_A, URL_B]) {
      await typeUrl(url)
      expect(alerts()[0]).toContain('Nepavyko atsisiųsti SVG')
    }
  })

  test('shows an invalid svg error', async () => {
    respondWith(() => new Response('<html></html>'))
    await typeUrl(URL_A)
    expect(alerts()).toEqual(['Faile nėra taisyklingo SVG.'])
  })

  test('shows an error when the preview cannot be displayed', async () => {
    respondWith(() => new Response(SVG))
    const fire = (type: string) =>
      act(async () => {
        container.querySelector('img')!.dispatchEvent(new Event(type))
      })

    await typeUrl(URL_A)
    await fire('error')
    expect(alerts()[0]).toContain('Naršyklė negali parodyti šio SVG')

    await typeUrl(URL_B)
    expect(alerts()).toEqual([])

    await typeUrl(URL_A)
    await fire('load')
    expect(alerts()).toEqual([])
  })

  test('keeps the later steps closed for an svg the browser cannot show', async () => {
    respondWith(() => new Response(SVG))
    const disabledSteps = () =>
      container.querySelectorAll('.step-bar__steps button:disabled').length
    const fire = (type: string) =>
      act(async () => {
        container.querySelector('img')!.dispatchEvent(new Event(type))
      })

    await typeUrl(URL_A)
    expect(disabledSteps()).toBe(0)

    await fire('error')
    expect(disabledSteps()).toBe(4)

    await fire('load')
    expect(disabledSteps()).toBe(0)
  })

  test('shows only the parse error for a broken invalid svg', async () => {
    respondWith(() => new Response('<html></html>'))
    await typeUrl(URL_A)
    await act(async () => {
      container.querySelector('img')!.dispatchEvent(new Event('error'))
    })
    expect(alerts()).toEqual(['Faile nėra taisyklingo SVG.'])
  })

  test('shows invalid regex and no matches errors', async () => {
    respondWith(() => new Response(SVG))
    await typeRegex('(')
    expect(alerts()).toEqual(['Neteisingas regex.'])

    await typeUrl(URL_A)
    await typeRegex('nothing-\\d+')
    expect(alerts()[0]).toContain('Šablonas neatitiko nė vieno regiono')
    expect(container.textContent).not.toContain('Rasta regionų')
  })

  test('ignores a response for a url which was replaced', async () => {
    const slow = Promise.withResolvers<Response>()
    respondWith((url) => (url === URL_A ? slow.promise : new Response(SVG)))

    await typeUrl(URL_A)
    expect(container.textContent).toContain('Siunčiama')
    await typeUrl(URL_B)
    await typeRegex('(?<=kp-region-)\\d+')
    await act(async () => slow.resolve(new Response('<html></html>')))

    expect(alerts()).toEqual([])
    expect(container.textContent).toContain('Rasta regionų: 2')
  })

  test('moves between the windows and keeps the source', async () => {
    const fetchSpy = respondWith(() => new Response(SVG))
    await typeUrl(URL_A)
    await typeRegex('(?<=kp-region-)\\d+')

    const click = (text: string) =>
      act(async () => {
        Array.from(container.querySelectorAll('button'))
          .find((b) => b.textContent === text)
          ?.click()
      })

    for (const title of [
      'Kalibravimas',
      'Peržiūra',
      'Legenda',
      'Išsaugojimas',
    ]) {
      await click('Pirmyn')
      expect(container.querySelector('h2')?.textContent).toBe(title)
    }
    await click('1. Šaltinis')

    expect(container.textContent).toContain('Rasta regionų: 2')
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  test('useBaseForm throws outside provider', () => {
    function Bad() {
      useBaseForm()
      return null
    }
    expect(() => renderToStaticMarkup(<Bad />)).toThrow(
      'useBaseForm must be used within BaseFormProvider'
    )
  })
})

describe('BaseNew tabs in the address', () => {
  test('stays on the source until there is an SVG', async () => {
    await act(async () => {
      window.history.replaceState(null, '', '#regions')
      window.dispatchEvent(new Event('hashchange'))
    })

    expect(window.location.hash).toBe('#source')
    expect(container.querySelector('[aria-current="step"]')?.textContent).toBe(
      '1. Šaltinis'
    )
  })
})
