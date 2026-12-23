import {beforeEach, describe, expect, mock, test} from 'bun:test'
import {act} from 'react'
import {createRoot} from 'react-dom/client'
import {PreviewWindow} from 'src/routes/upload/PreviewWindow.tsx'
import {UploadProvider} from 'src/routes/upload/useUpload.tsx'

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

describe('PreviewWindow', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  test('renders preview with legend, stripes and image toggle', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: 'https://example.com/map.png',
          mapName: '',
          alignmentPoints: [],
          transform: {
            xOffset: 10,
            yOffset: 20,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [
            {
              name: 'Legenda',
              points: [
                {x: 100, y: 100},
                {x: 500, y: 400},
              ],
              values: [
                {id: 'v1', label: 'Vienas', color: '#f00'},
                {id: 'v2', label: '', color: '#0f0'},
              ],
            },
          ],
          paintedPoints: {kp_1: ['v1', 'v2'], kp_3: ['missing']},
        },
        currentWindow: 'preview',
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
          <PreviewWindow />
        </UploadProvider>
      )
    })
    await flush()

    expect(container.textContent).toContain('Nudažyta taškų:')
    expect(
      container.querySelector('[aria-label="Sugeneruota legenda"]')
    ).not.toBeNull()
    const svgTexts = Array.from(container.querySelectorAll('svg text')).map(
      (n) => n.textContent
    )
    expect(svgTexts).toContain('Legenda')
    expect(svgTexts).toContain('Vienas')
    expect(svgTexts).toContain('—')
    expect(
      container.querySelector('img[alt="Originalus žemėlapis"]')
    ).not.toBeNull()
    expect(container.querySelectorAll('pattern').length).toBe(1)
    expect(container.querySelectorAll('svg path').length).toBe(3)

    // toggle image off
    const toggle = container.querySelector(
      'input[type="checkbox"]'
    ) as HTMLInputElement
    expect(toggle.checked).toBe(true)
    await act(async () => {
      toggle.click()
    })
    expect(
      container.querySelector('img[alt="Originalus žemėlapis"]')
    ).toBeNull()

    // toggle back on
    await act(async () => {
      toggle.click()
    })
    expect(
      container.querySelector('img[alt="Originalus žemėlapis"]')
    ).not.toBeNull()

    const originalCreateObjectURL = URL.createObjectURL
    const originalRevokeObjectURL = URL.revokeObjectURL
    const originalOpen = window.open
    const originalSetTimeout = globalThis.setTimeout
    let openedUrl = ''
    let revokedUrl = ''
    URL.createObjectURL = mock(
      () => 'blob:svg'
    ) as unknown as typeof URL.createObjectURL
    URL.revokeObjectURL = mock((url: string) => {
      revokedUrl = url
    }) as unknown as typeof URL.revokeObjectURL
    window.open = mock((url?: string | URL) => {
      openedUrl = String(url)
      return null
    }) as unknown as typeof window.open
    globalThis.setTimeout = ((fn: TimerHandler) => {
      ;(fn as () => void)()
      return 0 as unknown as ReturnType<typeof setTimeout>
    }) as unknown as typeof setTimeout

    const exportBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Eksportuoti SVG')
    ) as HTMLButtonElement
    await act(async () => {
      exportBtn.click()
    })
    expect(openedUrl).toBe('blob:svg')
    expect(revokedUrl).toBe('blob:svg')

    // export with image hidden (covers showImage false branch)
    await act(async () => {
      toggle.click()
    })
    await act(async () => {
      exportBtn.click()
    })

    URL.createObjectURL = originalCreateObjectURL
    URL.revokeObjectURL = originalRevokeObjectURL
    window.open = originalOpen
    globalThis.setTimeout = originalSetTimeout
    globalThis.fetch = originalFetch
  })

  test('renders empty state and handles fetch error', async () => {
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
        currentWindow: 'preview',
      })
    )

    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(
      async () => new Response('no', {status: 500})
    ) as unknown as typeof fetch

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <PreviewWindow />
        </UploadProvider>
      )
    })
    await flush()

    expect(container.textContent).toContain(
      'Nepavyko užkrauti žemėlapio duomenų.'
    )
    expect(container.textContent).toContain('Legenda tuščia.')
    expect(
      container.querySelector('img[alt="Originalus žemėlapis"]')
    ).toBeNull()

    globalThis.fetch = originalFetch
  })

  test('exports svg with no legend or image', async () => {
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
        currentWindow: 'preview',
      })
    )

    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(async (url: string) => {
      if (String(url).includes('points.json'))
        return new Response(JSON.stringify(POINTS))
      return new Response(MAP_SVG)
    }) as unknown as typeof fetch

    const originalCreateObjectURL = URL.createObjectURL
    const originalOpen = window.open
    let opened = ''
    URL.createObjectURL = mock(
      () => 'blob:empty'
    ) as unknown as typeof URL.createObjectURL
    URL.revokeObjectURL = mock(
      () => {}
    ) as unknown as typeof URL.revokeObjectURL
    window.open = mock((url?: string | URL) => {
      opened = String(url)
      return null
    }) as unknown as typeof window.open
    globalThis.setTimeout = ((fn: TimerHandler) => {
      ;(fn as () => void)()
      return 0 as unknown as ReturnType<typeof setTimeout>
    }) as unknown as typeof setTimeout

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <PreviewWindow />
        </UploadProvider>
      )
    })
    await flush()

    const exportBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Eksportuoti SVG')
    ) as HTMLButtonElement
    await act(async () => {
      exportBtn.click()
    })
    expect(opened).toBe('blob:empty')

    URL.createObjectURL = originalCreateObjectURL
    window.open = originalOpen
    globalThis.fetch = originalFetch
  })

  test('ignores late load after unmount', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: '',
          mapName: 'X',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [
            {name: 'L', values: [{id: 'v1', label: 'A', color: '#000'}]},
          ],
          paintedPoints: {},
        },
        currentWindow: 'preview',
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
          <PreviewWindow />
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

    globalThis.fetch = originalFetch
  })
})
