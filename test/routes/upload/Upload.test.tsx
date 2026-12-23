import {afterAll, beforeEach, describe, expect, mock, test} from 'bun:test'
import {act, createElement} from 'react'
import {createRoot} from 'react-dom/client'
import {renderToStaticMarkup} from 'react-dom/server'

mock.module('src/routes/upload/UploadAdjustWindow.tsx', () => ({
  UploadAdjustWindow: () => createElement('div', null, 'MOCK_UPLOAD_ADJUST'),
}))
mock.module('src/routes/upload/NameLegendWindow.tsx', () => ({
  NameLegendWindow: () => createElement('div', null, 'MOCK_NAME_LEGEND'),
}))
mock.module('src/routes/upload/PaintingWindow.tsx', () => ({
  PaintingWindow: () => createElement('div', null, 'MOCK_PAINTING'),
}))
mock.module('src/routes/upload/PreviewWindow.tsx', () => ({
  PreviewWindow: () => createElement('div', null, 'MOCK_PREVIEW'),
}))

const {default: Upload} = await import('src/routes/upload/Upload.tsx')
const {useUpload} = await import('src/routes/upload/useUpload.tsx')

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

afterAll(() => {
  mock.restore()
})

describe('Upload', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  test('useUpload throws outside provider', () => {
    function Bad() {
      useUpload()
      return null
    }

    expect(() => renderToStaticMarkup(createElement(Bad))).toThrow(
      'useUpload must be used within UploadProvider'
    )
  })

  test('navigates between windows', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(createElement(Upload))
    })

    expect(container.textContent).toContain('MOCK_UPLOAD_ADJUST')

    const click = (text: string) =>
      act(async () => {
        Array.from(container.querySelectorAll('button'))
          .find((b) => b.textContent === text)
          ?.click()
      })

    await click('Pirmyn')
    expect(container.textContent).toContain('MOCK_NAME_LEGEND')
    await click('Pirmyn')
    expect(container.textContent).toContain('MOCK_PAINTING')
    await click('Pirmyn')
    expect(container.textContent).toContain('MOCK_PREVIEW')

    await click('Atgal')
    expect(container.textContent).toContain('MOCK_PAINTING')

    await act(async () => {
      Array.from(container.querySelectorAll('button'))
        .find((b) => b.textContent?.includes('1. Įkėlimas ir derinimas'))
        ?.click()
    })
    expect(container.textContent).toContain('MOCK_UPLOAD_ADJUST')
  })

  test('persists state across reloads', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(createElement(Upload))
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
      root2.render(createElement(Upload))
    })

    expect(container2.textContent).toContain('MOCK_NAME_LEGEND')
  })

  test('falls back to default on bad storage', async () => {
    window.localStorage.setItem('upload-state', '{bad json')

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(createElement(Upload))
    })

    expect(container.textContent).toContain('MOCK_UPLOAD_ADJUST')
  })

  test('falls back to defaults for invalid stored values', async () => {
    window.localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: 123,
          mapName: 123,
          legendSets: [
            'nope',
            {
              name: 'x',
              values: [{id: '1', label: 'a', color: '#000'}],
              points: [
                {x: 1, y: 2},
                {x: 3, y: 4},
              ],
            },
            {name: 'bad', values: [{id: 1, label: 'a', color: '#000'}]},
            {name: 'bad2', values: [], points: [{x: 'a', y: 2}]},
            {name: 'bad3', values: [], points: 'nope'},
            {
              name: 'bad4',
              values: [],
              points: [
                {x: 1, y: 2},
                {x: 'a', y: 4},
              ],
            },
          ],
          alignmentPoints: [
            {id: 'lt-lv-sea', overlay: {x: 10, y: 20}},
            {id: 'lt-lv-by', base: {x: 'x', y: 2}, overlay: {x: 1, y: 2}},
            {id: 'lt-by-pl', base: {x: 1, y: 2}, overlay: {x: 1, y: 'y'}},
            {id: 'lt-pl-ru', base: {x: 1, y: 2}},
            {id: 'lt-ru-sea', overlay: {x: 1, y: 2}},
          ],
          transform: {
            xOffset: 'x',
            yOffset: 2,
            scaleX: 0,
            scaleY: Infinity,
            rotation: 0,
          },
        },
        currentWindow: 'name-legend',
      })
    )

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(createElement(Upload))
    })

    expect(container.textContent).toContain('MOCK_NAME_LEGEND')

    const buttons = Array.from(container.querySelectorAll('button'))
    const prev = buttons.find((button) => button.textContent === 'Atgal')
    await act(async () => {
      prev?.click()
    })
    expect(container.textContent).toContain('MOCK_UPLOAD_ADJUST')
    expect(container.textContent).not.toContain('NaN')
  })

  test('falls back when stored shape is wrong', async () => {
    const badStates = [
      {
        data: {
          imageUrl: 'x',
          mapName: 'm',
          alignmentPoints: 'bad',
          transform: 'bad',
          legendSets: 'bad',
          paintedPoints: 'bad',
        },
        currentWindow: 'nope',
      },
      {
        data: {
          imageUrl: 'x',
          mapName: 'm',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [],
          paintedPoints: ['bad'],
        },
        currentWindow: 'upload-adjust',
      },
      {
        data: {
          imageUrl: 'x',
          mapName: 'm',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [],
          paintedPoints: {a: 'bad'},
        },
        currentWindow: 'upload-adjust',
      },
      {
        data: {
          imageUrl: 'x',
          mapName: 'm',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [],
          paintedPoints: {a: [1]},
        },
        currentWindow: 'upload-adjust',
      },
      {
        data: {
          imageUrl: 'x',
          mapName: 'm',
          alignmentPoints: [],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [],
          paintedPoints: {a: ['v1']},
        },
        currentWindow: 'upload-adjust',
      },
    ]

    for (const state of badStates) {
      window.localStorage.setItem('upload-state', JSON.stringify(state))
      const container = document.createElement('div')
      document.body.appendChild(container)
      const root = createRoot(container)
      await act(async () => {
        root.render(createElement(Upload))
      })
      expect(container.textContent).toContain('MOCK_UPLOAD_ADJUST')
      await act(async () => {
        root.unmount()
      })
    }
  })
})
