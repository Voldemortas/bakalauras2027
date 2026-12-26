import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import * as useZoomModule from 'src/routes/common/useZoom.ts'
import {UploadAdjustWindow} from 'src/routes/upload/UploadAdjustWindow.tsx'
import {UploadProvider} from 'src/routes/upload/useUpload.tsx'

function setInput(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set
  setter?.call(input, value)
  input.dispatchEvent(new Event('input', {bubbles: true}))
}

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

let roots: Root[] = []

function mount(container: Element) {
  const root = createRoot(container)
  roots.push(root)
  return root
}

describe('UploadAdjustWindow', () => {
  beforeEach(() => {
    localStorage.clear()
    mockUseZoom()
  })

  afterEach(async () => {
    await act(async () => roots.forEach((root) => root.unmount()))
    roots = []
    mock.restore()
  })

  test('uses the zoom for its map and controls', async () => {
    zoom.zoom = 2
    const container = document.createElement('div')
    const root = mount(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <UploadAdjustWindow />
        </UploadProvider>
      )
    })
    const map = container.querySelector<HTMLImageElement>(
      'img[alt="Bazinis žemėlapis"]'
    )!

    for (const text of ['+', '-', '100%']) {
      await act(async () => {
        Array.from(container.querySelectorAll('button'))
          .find((b) => b.textContent === text)!
          .click()
      })
    }

    expect(map.parentElement?.style.width).toBe('200%')
    expect(zoom.zoomIn).toHaveBeenCalledTimes(1)
    expect(zoom.zoomOut).toHaveBeenCalledTimes(1)
    expect(zoom.resetZoom).toHaveBeenCalledTimes(1)
    expect(zoom.viewportRef.current?.contains(map)).toBe(true)
  })

  test('default help open and escape non-escape key', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = mount(container)

    await act(async () => {
      root.render(
        <UploadProvider>
          <UploadAdjustWindow />
        </UploadProvider>
      )
    })

    const details = container.querySelector('details') as HTMLDetailsElement
    expect(details.open).toBe(true)

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter'}))
    })
    expect(container.textContent).toContain('▶')
  })

  test('sets image url, logs coords and restores points', async () => {
    localStorage.setItem('upload-help-open', 'false')

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = mount(container)

    await act(async () => {
      root.render(
        <UploadProvider>
          <UploadAdjustWindow />
        </UploadProvider>
      )
    })

    const details = container.querySelector('details') as HTMLDetailsElement
    await act(async () => {
      details.dispatchEvent(new Event('toggle'))
    })

    const input = container.querySelector(
      'input[type="url"]'
    ) as HTMLInputElement
    await act(async () => {
      setInput(input, 'https://example.com/map.png')
    })

    const overlay = container.querySelector(
      'img[alt="Uždedamas žemėlapis"]'
    ) as HTMLImageElement
    overlay.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 390.4,
        height: 288.8,
        right: 390.4,
        bottom: 288.8,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect

    await act(async () => {
      overlay.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 100, clientY: 50})
      )
    })

    expect(container.textContent).toContain('▶')

    const restoreButtons = Array.from(
      container.querySelectorAll('button')
    ).filter((b) => b.textContent === 'Atstatyti')
    await act(async () => {
      restoreButtons[0]?.click()
    })
    expect(container.textContent).not.toContain('▶')

    const pointButtons = Array.from(
      container.querySelectorAll('button')
    ).filter((b) =>
      b.textContent?.includes('Lietuvos – Baltijos jūros – Latvijos sankirta')
    )
    await act(async () => {
      pointButtons[0]?.click()
    })
    expect(container.textContent).toContain('▶')
    await act(async () => {
      pointButtons[0]?.click()
    })
    expect(container.textContent).not.toContain('▶')

    await act(async () => {
      pointButtons[0]?.click()
    })
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))
    })
    expect(container.textContent).not.toContain('▶')

    await act(async () => {
      overlay.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 10, clientY: 10})
      )
    })

    await act(async () => {
      pointButtons[0]?.click()
    })
    await act(async () => {
      overlay.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 100, clientY: 50})
      )
    })

    const reset = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Atstatyti taškus'
    )
    await act(async () => {
      reset?.click()
    })

    const getNumberInput = (label: string) =>
      Array.from(container.querySelectorAll('label'))
        .find((l) => l.textContent?.includes(label))
        ?.querySelector('input') as HTMLInputElement

    for (const label of [
      'X poslinkis',
      'Y poslinkis',
      'X mastelis',
      'Y mastelis',
      'Pasukimas',
    ]) {
      await act(async () => {
        setInput(getNumberInput(label), '')
      })
      await act(async () => {
        setInput(getNumberInput(label), 'abc')
      })
    }
    // scale zero is ignored
    await act(async () => {
      setInput(getNumberInput('X mastelis'), '0')
    })
    await act(async () => {
      setInput(getNumberInput('Y mastelis'), '0')
    })

    await act(async () => {
      setInput(getNumberInput('X poslinkis'), '12')
    })
    await act(async () => {
      setInput(getNumberInput('Y poslinkis'), '34')
    })
    await act(async () => {
      setInput(getNumberInput('X mastelis'), '1.5')
    })
    await act(async () => {
      setInput(getNumberInput('Y mastelis'), '0.5')
    })
    await act(async () => {
      setInput(getNumberInput('Pasukimas'), '15')
    })

    await act(async () => {
      root.unmount()
    })
  })
})
