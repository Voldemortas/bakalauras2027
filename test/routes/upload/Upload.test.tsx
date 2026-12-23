import {beforeEach, describe, expect, test} from 'bun:test'
import {act} from 'react'
import {createRoot} from 'react-dom/client'
import {renderToStaticMarkup} from 'react-dom/server'
import Upload from 'src/routes/upload/Upload.tsx'
import {UploadProvider, useUpload} from 'src/routes/upload/useUpload.tsx'

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

describe('Upload', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('useUpload throws outside provider', () => {
    function Bad() {
      useUpload()
      return null
    }

    expect(() => renderToStaticMarkup(<Bad />)).toThrow(
      'useUpload must be used within UploadProvider'
    )
  })

  test('navigates between windows', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(<Upload />)
    })

    expect(container.textContent).toContain('Įkėlimas ir derinimas')

    const click = (text: string) =>
      act(async () => {
        Array.from(container.querySelectorAll('button'))
          .find((b) => b.textContent === text)
          ?.click()
      })

    await click('Pirmyn')
    expect(container.textContent).toContain('PAVADINIMAS IR LEGENDA')
    await click('Pirmyn')
    expect(container.textContent).toContain('DAŽYMAS')
    await click('Pirmyn')
    expect(container.textContent).toContain('PERŽIŪRA')

    await click('Atgal')
    expect(container.textContent).toContain('DAŽYMAS')

    // direct nav click
    await act(async () => {
      Array.from(container.querySelectorAll('button'))
        .find((b) => b.textContent?.includes('1. Įkėlimas ir derinimas'))
        ?.click()
    })
    expect(container.textContent).toContain('Įkėlimas ir derinimas')
  })

  test('persists state across reloads', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(<Upload />)
    })

    const next = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent === 'Pirmyn'
    )
    await act(async () => {
      next?.click()
    })

    await act(async () => {
      root.unmount()
    })

    const container2 = document.createElement('div')
    document.body.appendChild(container2)
    const root2 = createRoot(container2)

    await act(async () => {
      root2.render(<Upload />)
    })

    expect(container2.textContent).toContain('PAVADINIMAS IR LEGENDA')
  })

  test('falls back to default on bad storage', async () => {
    localStorage.setItem('upload-state', '{bad json')

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(<Upload />)
    })

    expect(container.textContent).toContain('Įkėlimas ir derinimas')
  })

  test('falls back to defaults for invalid stored values', async () => {
    localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: 123,
          legendSets: 'nope',
          alignmentPoints: [
            {id: 'lt-lv-sea', overlay: {x: 10, y: 20}},
            {id: 'lt-lv-by', overlay: 'nope'},
            {id: 'lt-by-pl', overlay: {x: 1}},
            {id: 'lt-pl-ru', overlay: {x: NaN, y: 2}},
            {id: 'lt-ru-sea', overlay: {x: 1, y: Infinity}},
          ],
          transform: {
            xOffset: 'x',
            yOffset: null,
            scaleX: 0,
            scaleY: NaN,
            rotation: Infinity,
          },
        },
        currentWindow: 'unknown',
      })
    )

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(<Upload />)
    })

    expect(container.textContent).toContain('Įkėlimas ir derinimas')

    // covers missing transform / missing data fields / non-object transform
    localStorage.setItem(
      'upload-state',
      JSON.stringify({data: {transform: 'bad'}, currentWindow: 'upload-adjust'})
    )
    const c2 = document.createElement('div')
    document.body.appendChild(c2)
    const root2 = createRoot(c2)
    await act(async () => {
      root2.render(<Upload />)
    })
    expect(c2.textContent).toContain('Įkėlimas ir derinimas')
  })

  test('setData updates persisted data', async () => {
    function Setter() {
      const {data, setData} = useUpload()
      return (
        <button
          onClick={() => setData({...data, imageUrl: 'http://example.com'})}
        >
          {data.imageUrl || 'empty'}
        </button>
      )
    }

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(
        <UploadProvider>
          <Setter />
        </UploadProvider>
      )
    })

    expect(container.textContent).toContain('empty')
    const button = container.querySelector('button')
    await act(async () => {
      button?.click()
    })

    expect(container.textContent).toContain('http://example.com')
  })
})
