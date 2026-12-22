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

    expect(container.textContent).toContain('UPLOAD & MAP ADJUSTMENT')
    expect(container.textContent).not.toContain('Generating')

    const next = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent === 'Next'
    )
    const back = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent === 'Back'
    )

    await act(async () => {
      next?.click()
    })
    expect(container.textContent).toContain('NAME & LEGEND')

    await act(async () => {
      back?.click()
    })
    expect(container.textContent).toContain('UPLOAD & MAP ADJUSTMENT')

    await act(async () => {
      next?.click()
    })
    await act(async () => {
      next?.click()
    })
    expect(container.textContent).toContain('PAINTING')

    await act(async () => {
      next?.click()
    })
    expect(container.textContent).toContain('PREVIEW')

    const nameLegend = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent === '2. Name & Legend'
    )
    await act(async () => {
      nameLegend?.click()
    })
    expect(container.textContent).toContain('NAME & LEGEND')
  })

  test('persists state across reloads', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(<Upload />)
    })

    const next = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent === 'Next'
    )
    await act(async () => {
      next?.click()
    })
    expect(container.textContent).toContain('NAME & LEGEND')

    await act(async () => {
      root.unmount()
    })

    const container2 = document.createElement('div')
    document.body.appendChild(container2)
    const root2 = createRoot(container2)

    await act(async () => {
      root2.render(<Upload />)
    })

    expect(container2.textContent).toContain('NAME & LEGEND')
  })

  test('falls back to default on bad storage', async () => {
    localStorage.setItem('upload-state', '{bad json')

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(<Upload />)
    })

    expect(container.textContent).toContain('UPLOAD & MAP ADJUSTMENT')
  })

  test('falls back to defaults for invalid stored values', async () => {
    localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {imageUrl: 123, legendSets: 'nope'},
        currentWindow: 'unknown',
      })
    )

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(<Upload />)
    })

    expect(container.textContent).toContain('UPLOAD & MAP ADJUSTMENT')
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
    expect(
      JSON.parse(localStorage.getItem('upload-state') ?? '{}').data.imageUrl
    ).toBe('http://example.com')
  })
})
