import {beforeEach, describe, expect, mock, test} from 'bun:test'
import {act} from 'react'
import {createRoot} from 'react-dom/client'
import {PaintingWindow} from 'src/routes/upload/PaintingWindow.tsx'
import {UploadProvider, useUpload} from 'src/routes/upload/useUpload.tsx'

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

const POINTS = [
  {id: 'kp_1', x: 100, y: 100, name: 'A'},
  {id: 'kp_2', x: 200, y: 200, name: 'B'},
  {id: 'kp_3', x: 300, y: 300, name: 'C'},
]
const MAP_SVG = `<svg xmlns="http://www.w3.org/2000/svg"><path id="r_1" d="M0,0L1,0L1,1Z" class="surveyCell" /><path id="r_2" d="M2,0L3,0L3,1Z" class="surveyCell" /><path id="r_3" d="M4,0L5,0L5,1Z" class="surveyCell" /></svg>`

async function flush() {
  await act(async () => {})
}

describe('PaintingWindow', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  test('shows message when no legend values', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: '',
          mapName: '',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [],
          paintedPoints: {},
        },
        currentWindow: 'painting',
      })
    )

    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(async (url: string) => {
      if (String(url).includes('points.json'))
        return new Response(JSON.stringify(POINTS))
      return new Response(MAP_SVG)
    }) as unknown as typeof fetch

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <PaintingWindow />
        </UploadProvider>
      )
    })
    await flush()

    expect(container.textContent).toContain(
      'Pirmiausia pridėk legendos reikšmes'
    )
    globalThis.fetch = originalFetch
  })

  test('select/unselect single and all and polygon', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: '',
          mapName: '',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [
            {
              name: 'Legenda',
              values: [
                {id: 'v1', label: 'Vienas', color: '#f00'},
                {id: 'v2', label: 'Du', color: '#0f0'},
              ],
            },
          ],
          paintedPoints: {},
        },
        currentWindow: 'painting',
      })
    )

    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(async (url: string) => {
      if (String(url).includes('points.json'))
        return new Response(JSON.stringify(POINTS))
      return new Response(MAP_SVG)
    }) as unknown as typeof fetch

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <PaintingWindow />
        </UploadProvider>
      )
    })
    await flush()

    const byText = (text: string) =>
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(text)
      ) as HTMLButtonElement

    const paths = () => Array.from(container.querySelectorAll('path'))

    // select one
    await act(async () => {
      byText('Pažymėti vieną').click()
    })
    await act(async () => {
      paths()[0]!.dispatchEvent(new MouseEvent('click', {bubbles: true}))
    })
    // click again (already selected) - no-op
    await act(async () => {
      paths()[0]!.dispatchEvent(new MouseEvent('click', {bubbles: true}))
    })
    // finish select-one mode
    await act(async () => {
      byText('Baigti: Pažymėti vieną').click()
    })

    // unselect one
    await act(async () => {
      byText('Nužymėti vieną').click()
    })
    await act(async () => {
      paths()[0]!.dispatchEvent(new MouseEvent('click', {bubbles: true}))
    })
    // click again (already unselected) - no-op
    await act(async () => {
      paths()[0]!.dispatchEvent(new MouseEvent('click', {bubbles: true}))
    })
    await act(async () => {
      byText('Baigti: Nužymėti vieną').click()
    })

    // select all / unselect all
    await act(async () => {
      byText('Pažymėti visus').click()
    })
    await act(async () => {
      byText('Nužymėti visus').click()
    })

    // change active legend
    const select = container.querySelector('select') as HTMLSelectElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLSelectElement.prototype,
        'value'
      )?.set
      setter?.call(select, 'v2')
      select.dispatchEvent(new Event('change', {bubbles: true}))
    })

    // polygon select (big polygon covers both points)
    await act(async () => {
      byText('Pažymėti poligonu').click()
    })
    const svg = container.querySelector('svg') as SVGSVGElement
    svg.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 3781.8107219999997,
        height: 2867.145086,
        right: 0,
        bottom: 0,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 1000})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 1000})
      )
    })
    // clicking path while in polygon mode should add vertex (and not toggle)
    await act(async () => {
      paths()[0]!.dispatchEvent(new MouseEvent('click', {bubbles: true}))
    })
    // finish polygon (selects both)
    await act(async () => {
      byText('Baigti: Pažymėti poligonu').click()
    })

    // select polygon again (already selected -> no-op branch)
    await act(async () => {
      byText('Pažymėti poligonu').click()
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 1000})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 1000})
      )
    })
    await act(async () => {
      byText('Baigti: Pažymėti poligonu').click()
    })

    // polygon unselect
    await act(async () => {
      byText('Nužymėti poligonu').click()
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 1000})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 1000})
      )
    })
    await act(async () => {
      byText('Baigti: Nužymėti poligonu').click()
    })

    // unselect polygon again (already unselected -> no-op branch)
    await act(async () => {
      byText('Nužymėti poligonu').click()
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 1000})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 1000})
      )
    })
    await act(async () => {
      byText('Baigti: Nužymėti poligonu').click()
    })

    globalThis.fetch = originalFetch
  })

  test('handles cancelled load and missing selected value', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: '',
          mapName: '',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [
            {
              name: 'Legenda',
              values: [{id: 'v1', label: 'Vienas', color: '#f00'}],
            },
          ],
          paintedPoints: {},
        },
        currentWindow: 'painting',
      })
    )

    let resolvePoints: ((v: unknown) => void) | null = null
    let resolveSvg: ((v: unknown) => void) | null = null
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock((url: string) => {
      if (String(url).includes('points.json'))
        return new Promise((resolve) => {
          resolvePoints = (v) => resolve(new Response(JSON.stringify(v)))
        })
      return new Promise((resolve) => {
        resolveSvg = (v) => resolve(new Response(v as string))
      })
    }) as unknown as typeof fetch

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <PaintingWindow />
        </UploadProvider>
      )
    })
    await act(async () => {
      root.unmount()
    })
    await act(async () => {
      resolvePoints?.(POINTS)
      resolveSvg?.(MAP_SVG)
    })

    globalThis.fetch = mock(async (url: string) => {
      if (String(url).includes('points.json'))
        return new Response(JSON.stringify(POINTS))
      return new Response(MAP_SVG)
    }) as unknown as typeof fetch

    function Harness() {
      const {data, setData} = useUpload()
      return (
        <div>
          <button
            type="button"
            onClick={() =>
              setData({...data, legendSets: [{name: 'L', values: []}]})
            }
          >
            clear-values
          </button>
          <PaintingWindow />
        </div>
      )
    }

    const container2 = document.createElement('div')
    document.body.appendChild(container2)
    const root2 = createRoot(container2)
    await act(async () => {
      root2.render(
        <UploadProvider>
          <Harness />
        </UploadProvider>
      )
    })
    await flush()

    const clear = Array.from(container2.querySelectorAll('button')).find(
      (b) => b.textContent === 'clear-values'
    )
    await act(async () => {
      clear?.click()
    })
    await flush()

    expect(container2.textContent).toContain(
      'Pirmiausia pridėk legendos reikšmes'
    )
    globalThis.fetch = originalFetch
  })

  test('covers unselect keeping other values and degenerate polygon', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: '',
          mapName: '',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [
            {
              name: 'Legenda',
              values: [
                {id: 'v1', label: 'Vienas', color: '#f00'},
                {id: 'v2', label: 'Du', color: '#0f0'},
              ],
            },
          ],
          // kp_1 has both values -> unselect v1 should keep v2
          paintedPoints: {
            kp_1: ['v1', 'v2'],
            kp_2: ['v1', 'v2'],
            kp_3: ['v1', 'v2'],
          },
        },
        currentWindow: 'painting',
      })
    )

    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(async (url: string) => {
      if (String(url).includes('points.json'))
        return new Response(JSON.stringify(POINTS))
      return new Response(MAP_SVG)
    }) as unknown as typeof fetch

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <PaintingWindow />
        </UploadProvider>
      )
    })
    await flush()

    const byText = (text: string) =>
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(text)
      ) as HTMLButtonElement

    // unselect all for v1 (all selected) -> keeps v2 on points (covers line 168)
    await act(async () => {
      byText('Nužymėti visus').click()
    })

    // degenerate polygon apply (<3 points) covers guard
    const svg = container.querySelector('svg') as SVGSVGElement
    svg.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 3904,
        height: 2888,
        right: 3904,
        bottom: 2888,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect
    await act(async () => {
      byText('Pažymėti poligonu').click()
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 10, clientY: 0})
      )
    })
    // only 2 points -> finish applies guard/cancel
    await act(async () => {
      byText('Baigti: Pažymėti poligonu').click()
    })
    expect(container.textContent).toContain('Pažymėti poligonu')

    // re-add v1 so points have both [v2,v1], then polygon-unselect v1 keeps v2 (covers line 190)
    await act(async () => {
      byText('Pažymėti visus').click()
    })
    await act(async () => {
      byText('Nužymėti poligonu').click()
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 1000, clientY: 1000})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 1000})
      )
    })
    await act(async () => {
      byText('Baigti: Nužymėti poligonu').click()
    })

    globalThis.fetch = originalFetch
  })

  test('confirm on partial select-all and polygon keyboard shortcuts', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: '',
          mapName: '',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [
            {
              name: 'Legenda',
              values: [{id: 'v1', label: 'Vienas', color: '#f00'}],
            },
          ],
          paintedPoints: {kp_1: ['v1']},
        },
        currentWindow: 'painting',
      })
    )
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(async (url: string) => {
      if (String(url).includes('points.json'))
        return new Response(JSON.stringify(POINTS))
      return new Response(MAP_SVG)
    }) as unknown as typeof fetch

    const originalConfirm = window.confirm
    const confirms: boolean[] = []
    window.confirm = ((_msg?: string) => {
      confirms.push(true)
      return false
    }) as typeof window.confirm

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <PaintingWindow />
        </UploadProvider>
      )
    })
    await flush()

    const byText = (text: string) =>
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(text)
      ) as HTMLButtonElement

    // partial selection -> confirm shown, rejected
    await act(async () => {
      byText('Pažymėti visus').click()
    })
    // accept confirm
    window.confirm = (() => true) as typeof window.confirm
    await act(async () => {
      byText('Pažymėti visus').click()
    })
    // all selected -> no confirm needed
    await act(async () => {
      byText('Pažymėti visus').click()
    })

    // partial after unselect one
    await act(async () => {
      byText('Nužymėti vieną').click()
    })
    const paths = () => Array.from(container.querySelectorAll('svg path'))
    await act(async () => {
      paths()[0]!.dispatchEvent(new MouseEvent('click', {bubbles: true}))
    })
    await act(async () => {
      byText('Baigti: Nužymėti vieną').click()
    })
    // now partial
    window.confirm = (() => true) as typeof window.confirm
    await act(async () => {
      byText('Nužymėti visus').click()
    })

    // polygon mode keyboard shortcuts
    const svg = container.querySelector('svg') as SVGSVGElement
    const pt = {
      x: 0,
      y: 0,
      matrixTransform: (_m: unknown) => ({x: pt.x, y: pt.y}),
    }
    ;(svg as unknown as {createSVGPoint: () => typeof pt}).createSVGPoint =
      () => pt
    ;(
      svg as unknown as {getScreenCTM: () => {inverse: () => unknown}}
    ).getScreenCTM = () => ({inverse: () => ({})})
    svg.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 3904,
        height: 2888,
        right: 3904,
        bottom: 2888,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect
    await act(async () => {
      byText('Pažymėti poligonu').click()
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 0, clientY: 0})
      )
    })
    await act(async () => {
      svg.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 100, clientY: 0})
      )
    })
    // ctrl+z removes last point
    await act(async () => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {key: 'z', ctrlKey: true})
      )
    })
    // ESC cancels polygon mode
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))
    })
    expect(container.textContent).toContain('Pažymėti poligonu')

    // ctrl+z outside polygon mode does nothing harmful
    await act(async () => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {key: 'z', ctrlKey: true})
      )
    })

    window.confirm = originalConfirm
    globalThis.fetch = originalFetch
  })

  test('shows stripes for overlaps and hover in single mode', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: 'https://example.com/m.png',
          mapName: '',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [
            {
              name: 'Legenda',
              values: [
                {id: 'v1', label: 'Vienas', color: '#f00'},
                {id: 'v2', label: 'Du', color: '#0f0'},
              ],
            },
          ],
          paintedPoints: {kp_1: ['v1', 'v2'], kp_2: ['missing']},
        },
        currentWindow: 'painting',
      })
    )
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(async (url: string) => {
      if (String(url).includes('points.json'))
        return new Response(JSON.stringify(POINTS))
      return new Response(MAP_SVG)
    }) as unknown as typeof fetch

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <PaintingWindow />
        </UploadProvider>
      )
    })
    await flush()

    // stripe pattern rendered
    expect(container.querySelector('pattern')).not.toBeNull()
    expect(container.querySelectorAll('svg path').length).toBe(3)

    const byText = (text: string) =>
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(text)
      ) as HTMLButtonElement
    const paths = Array.from(container.querySelectorAll('svg path'))

    // hover in single mode
    await act(async () => {
      byText('Pažymėti vieną').click()
    })
    await act(async () => {
      paths[0]!.dispatchEvent(new MouseEvent('mouseover', {bubbles: true}))
    })
    await act(async () => {
      paths[0]!.dispatchEvent(new MouseEvent('mouseout', {bubbles: true}))
    })
    // mouse events outside single mode do nothing
    await act(async () => {
      byText('Baigti: Pažymėti vieną').click()
    })
    await act(async () => {
      paths[0]!.dispatchEvent(new MouseEvent('mouseover', {bubbles: true}))
    })
    await act(async () => {
      paths[0]!.dispatchEvent(new MouseEvent('mouseout', {bubbles: true}))
    })

    globalThis.fetch = originalFetch
  })

  test('shows error on fetch failure', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: '',
          mapName: '',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [
            {
              name: 'Legenda',
              values: [{id: 'v1', label: 'Vienas', color: '#f00'}],
            },
          ],
          paintedPoints: {},
        },
        currentWindow: 'painting',
      })
    )
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(
      async () => new Response('no', {status: 404})
    ) as unknown as typeof fetch
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <PaintingWindow />
        </UploadProvider>
      )
    })
    await flush()
    expect(container.textContent).toContain(
      'Nepavyko užkrauti žemėlapio duomenų.'
    )
    globalThis.fetch = originalFetch
  })
})
