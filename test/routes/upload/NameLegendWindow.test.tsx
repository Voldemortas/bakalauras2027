import {beforeEach, describe, expect, test} from 'bun:test'
import {act} from 'react'
import {createRoot} from 'react-dom/client'
import {NameLegendWindow} from 'src/routes/upload/NameLegendWindow.tsx'
import {UploadProvider} from 'src/routes/upload/useUpload.tsx'

function setInput(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set
  setter?.call(input, value)
  input.dispatchEvent(new Event('input', {bubbles: true}))
}

describe('NameLegendWindow', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('edits map name, legend values and selects 2 points', async () => {
    localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: 'https://example.com/map.png',
          mapName: '',
          alignmentPoints: [
            {
              id: 'lt-lv-sea',
              label: 'a',
              base: {x: 182.1, y: 410.6},
              overlay: {x: 182.1, y: 410.6},
            },
            {
              id: 'lt-lv-by',
              label: 'b',
              base: {x: 3666.4, y: 846.1},
              overlay: {x: 3666.4, y: 846.1},
            },
            {
              id: 'lt-by-pl',
              label: 'c',
              base: {x: 1670.9, y: 2746.7},
              overlay: {x: 1670.9, y: 2746.7},
            },
            {
              id: 'lt-pl-ru',
              label: 'd',
              base: {x: 1235.3, y: 2311.1},
              overlay: {x: 1235.3, y: 2311.1},
            },
            {
              id: 'lt-ru-sea',
              label: 'e',
              base: {x: 277.2, y: 1321.3},
              overlay: {x: 277.2, y: 1321.3},
            },
          ],
          transform: {
            xOffset: 0,
            yOffset: 0,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          legendSets: [
            {name: '', values: [{id: 'legend-1', label: '', color: '#e63946'}]},
          ],
        },
        currentWindow: 'name-legend',
      })
    )

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(
        <UploadProvider>
          <NameLegendWindow />
        </UploadProvider>
      )
    })

    expect(container.textContent).toContain('Pavadinimas ir legenda')

    const mapName = Array.from(container.querySelectorAll('label'))
      .find((l) => l.textContent?.includes('Žemėlapio (legendos) pavadinimas'))
      ?.querySelector('input') as HTMLInputElement
    await act(async () => {
      setInput(mapName, 'Mano žemėlapis')
    })
    expect(mapName.value).toBe('Mano žemėlapis')

    // special char insert (no active input yet -> no-op)
    const acuteBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === '◌́'
    ) as HTMLButtonElement
    // click without focus first time in a fresh state is hard here since focus happened earlier; test both paths below

    await act(async () => {
      mapName.dispatchEvent(new FocusEvent('focusin', {bubbles: true}))
      mapName.dispatchEvent(new FocusEvent('focus', {bubbles: false}))
      mapName.focus()
    })
    mapName.setSelectionRange(mapName.value.length, mapName.value.length)

    const allCharBtns = Array.from(container.querySelectorAll('button')).filter(
      (b) =>
        b.getAttribute('title') !== null &&
        b.textContent &&
        b.textContent !== 'Pridėti reikšmę' &&
        b.textContent !== 'Pašalinti' &&
        b.textContent !== 'Atstatyti taškus'
    ) as HTMLButtonElement[]

    for (const btn of allCharBtns) {
      await act(async () => {
        btn.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}))
        btn.click()
      })
    }
    expect(mapName.value).toContain('æ')

    // combining mark insert into focused value input
    const firstValue = Array.from(
      container.querySelectorAll('li input[type="text"]')
    )[0] as HTMLInputElement
    await act(async () => {
      firstValue.dispatchEvent(new FocusEvent('focusin', {bubbles: true}))
      firstValue.dispatchEvent(new FocusEvent('focus', {bubbles: false}))
      firstValue.focus()
    })
    firstValue.setSelectionRange(
      firstValue.value.length,
      firstValue.value.length
    )
    await act(async () => {
      acuteBtn.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}))
      acuteBtn.click()
    })

    const add = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Pridėti reikšmę'
    )
    await act(async () => {
      add?.click()
    })

    const valueInputs = Array.from(
      container.querySelectorAll('li input[type="text"]')
    ) as HTMLInputElement[]
    expect(valueInputs.length).toBe(2)

    await act(async () => {
      setInput(valueInputs[0]!, 'A')
    })
    await act(async () => {
      setInput(valueInputs[1]!, 'A')
    })
    expect(container.textContent).toContain(
      'Legendos reikšmės turi būti unikalios'
    )

    await act(async () => {
      setInput(valueInputs[1]!, 'B')
    })

    const color = container.querySelector(
      'li input[type="color"]'
    ) as HTMLInputElement
    await act(async () => {
      setInput(color, '#123456')
    })

    const removeButtons = Array.from(
      container.querySelectorAll('button')
    ).filter((b) => b.textContent === 'Pašalinti')
    await act(async () => {
      removeButtons[0]?.click()
    })
    expect(container.querySelectorAll('li input[type="text"]').length).toBe(1)

    const imageBox = Array.from(container.querySelectorAll('div')).find((d) =>
      d.querySelector('img[alt="Legendos šaltinis"]')
    ) as HTMLDivElement
    imageBox.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 200,
        height: 100,
        right: 200,
        bottom: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect

    // mouse move with no points (no-op)
    await act(async () => {
      imageBox.dispatchEvent(
        new MouseEvent('mousemove', {bubbles: true, clientX: 5, clientY: 5})
      )
    })
    // first click
    await act(async () => {
      imageBox.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 10, clientY: 10})
      )
    })
    // mouse move to show preview
    await act(async () => {
      imageBox.dispatchEvent(
        new MouseEvent('mousemove', {bubbles: true, clientX: 50, clientY: 40})
      )
    })
    // mouse leave hides preview hover
    await act(async () => {
      imageBox.dispatchEvent(new MouseEvent('mouseleave', {bubbles: false}))
      imageBox.dispatchEvent(
        new MouseEvent('mouseout', {
          bubbles: true,
          relatedTarget: document.body,
        })
      )
    })
    // move again and second click
    await act(async () => {
      imageBox.dispatchEvent(
        new MouseEvent('mousemove', {bubbles: true, clientX: 50, clientY: 40})
      )
    })
    await act(async () => {
      imageBox.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 50, clientY: 40})
      )
    })

    // 2 points selected -> cropped/clipped view shown
    expect(container.querySelector('img[alt="Legendos šaltinis"]')).toBeNull()
    expect(container.querySelector('#legend-clip')).not.toBeNull()

    const reset = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Atstatyti taškus'
    )
    await act(async () => {
      reset?.click()
    })
    expect(
      container.querySelector('img[alt="Legendos šaltinis"]')
    ).not.toBeNull()
  })

  test('inserts special char into newly focused input without typing', async () => {
    localStorage.setItem(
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
            {name: '', values: [{id: 'legend-1', label: '', color: '#e63946'}]},
          ],
        },
        currentWindow: 'name-legend',
      })
    )
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <NameLegendWindow />
        </UploadProvider>
      )
    })

    const mapName = Array.from(container.querySelectorAll('label'))
      .find((l) => l.textContent?.includes('Žemėlapio (legendos) pavadinimas'))
      ?.querySelector('input') as HTMLInputElement
    const legendInput = container.querySelector(
      'li input[type="text"]'
    ) as HTMLInputElement
    const charBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'æ'
    ) as HTMLButtonElement

    // type in map name -> sets active ref
    await act(async () => {
      setInput(mapName, 'Žem')
    })
    // focus legend input but do not type
    await act(async () => {
      legendInput.focus()
      legendInput.dispatchEvent(new FocusEvent('focusin', {bubbles: true}))
    })
    legendInput.setSelectionRange(0, 0)
    // click char button (mousedown prevents focus move)
    await act(async () => {
      charBtn.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}))
      charBtn.click()
    })

    expect(legendInput.value).toContain('æ')
    expect(mapName.value).toBe('Žem')
  })

  test('creates unique ids after remove/add', async () => {
    localStorage.setItem(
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
              name: '',
              values: [{id: 'legend-1', label: 'A', color: '#e63946'}],
            },
          ],
        },
        currentWindow: 'name-legend',
      })
    )
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <NameLegendWindow />
        </UploadProvider>
      )
    })

    const add = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Pridėti reikšmę'
    ) as HTMLButtonElement
    await act(async () => {
      add.click()
    }) // add second
    const removeButtons = () =>
      Array.from(container.querySelectorAll('button')).filter(
        (b) => b.textContent === 'Pašalinti'
      ) as HTMLButtonElement[]
    await act(async () => {
      removeButtons()[0]!.click()
    }) // remove first
    await act(async () => {
      add.click()
    }) // add third (would collide with old length-based id)

    const inputs = Array.from(
      container.querySelectorAll('li input[type="text"]')
    ) as HTMLInputElement[]
    expect(inputs.length).toBe(2)

    await act(async () => {
      setInput(inputs[1]!, 'B')
    })
    const inputsAfter = Array.from(
      container.querySelectorAll('li input[type="text"]')
    ) as HTMLInputElement[]
    expect(inputsAfter[0]!.value).not.toBe('B')
    expect(inputsAfter[1]!.value).toBe('B')
  })

  test('special char does nothing without focused input', async () => {
    localStorage.setItem(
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
            {name: '', values: [{id: 'legend-1', label: '', color: '#e63946'}]},
          ],
        },
        currentWindow: 'name-legend',
      })
    )
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <NameLegendWindow />
        </UploadProvider>
      )
    })
    const charBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'æ'
    ) as HTMLButtonElement
    await act(async () => {
      if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur()
      charBtn.click()
    })
    expect(container.textContent).toContain('Pavadinimas ir legenda')

    // active ref null but focused input exists (fallback to document.activeElement)
    const mapName = Array.from(container.querySelectorAll('label'))
      .find((l) => l.textContent?.includes('Žemėlapio (legendos) pavadinimas'))
      ?.querySelector('input') as HTMLInputElement
    await act(async () => {
      mapName.focus()
    })
    mapName.setSelectionRange(mapName.value.length, mapName.value.length)
    await act(async () => {
      charBtn.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}))
      charBtn.click()
    })
    expect(mapName.value).toContain('æ')
  })

  test('handles missing legend box with ResizeObserver', async () => {
    const g = globalThis as unknown as {ResizeObserver?: unknown}
    const original = g.ResizeObserver
    g.ResizeObserver = class {
      observe() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver

    localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: 'https://example.com/map.png',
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
            {name: '', values: [{id: 'legend-1', label: '', color: '#e63946'}]},
          ],
        },
        currentWindow: 'name-legend',
      })
    )
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <NameLegendWindow />
        </UploadProvider>
      )
    })
    expect(container.textContent).toContain('Legendos reikšmės')
    g.ResizeObserver = original
  })

  test('observes legend box size when ResizeObserver exists', async () => {
    const g = globalThis as unknown as {ResizeObserver?: unknown}
    const original = g.ResizeObserver
    let observed = false
    let disconnected = false
    let cb: (() => void) | null = null
    g.ResizeObserver = class {
      constructor(_cb: () => void) {
        cb = _cb
      }
      observe() {
        observed = true
      }
      disconnect() {
        disconnected = true
      }
    } as unknown as typeof ResizeObserver

    localStorage.setItem(
      'upload-state',
      JSON.stringify({
        data: {
          imageUrl: 'https://example.com/map.png',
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
              name: '',
              values: [{id: 'legend-1', label: '', color: '#e63946'}],
              points: [
                {x: 1, y: 2},
                {x: 3, y: 4},
              ],
            },
          ],
        },
        currentWindow: 'name-legend',
      })
    )
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(
        <UploadProvider>
          <NameLegendWindow />
        </UploadProvider>
      )
    })
    expect(observed).toBe(true)
    await act(async () => {
      cb?.()
    })
    await act(async () => {
      root.unmount()
    })
    expect(disconnected).toBe(true)
    g.ResizeObserver = original
  })

  test('shows no-image message', async () => {
    localStorage.setItem(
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
        },
        currentWindow: 'name-legend',
      })
    )

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)

    await act(async () => {
      root.render(
        <UploadProvider>
          <NameLegendWindow />
        </UploadProvider>
      )
    })

    expect(container.textContent).toContain('Nėra paveikslo URL')
  })
})
