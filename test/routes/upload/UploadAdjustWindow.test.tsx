import {beforeEach, describe, expect, test} from 'bun:test'
import {act} from 'react'
import {createRoot} from 'react-dom/client'
import {UploadAdjustWindow} from 'src/routes/upload/UploadAdjustWindow.tsx'
import {UploadProvider} from 'src/routes/upload/useUpload.tsx'

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

function setInput(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set
  setter?.call(input, value)
  input.dispatchEvent(new Event('input', {bubbles: true}))
}

describe('UploadAdjustWindow', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('default help open and escape non-escape key', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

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
    const root = createRoot(container)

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

    const minus = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === '-'
    )
    const plus = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === '+'
    )
    const hundred = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === '100%'
    )
    await act(async () => {
      minus?.click()
    })
    await act(async () => {
      plus?.click()
    })
    await act(async () => {
      hundred?.click()
    })
    expect(container.textContent).toContain('100%')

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
  })
})
