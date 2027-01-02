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
import {SVG_URL_DELAY_MS, useBaseForm} from 'src/routes/base/useBaseForm.tsx'
import * as baseSvg from 'src/routes/base/parseBaseSvg.ts'
import * as regionsModule from 'src/routes/base/RegionsWindow.tsx'

const URL_A = 'https://example.com/a.svg'
const URL_B = 'https://example.com/b.svg'
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
  <path id="kp-1" data-name="Nida" d="M0 0h1v1z"/>
  <g transform="translate(2 0)"><path id="kp-1" d="M1 1h1v1z"/></g>
  <path id="kp-2" d="M3 3h1v1z" fill-rule="evenodd"/>
  <path id="lake-3" data-name="Plateliai" d="M5 5h1v1z"/>
</svg>`

let container: HTMLDivElement
let root: Root
let regions: ReturnType<typeof useBaseForm>['regions']

function RegionsProbe() {
  regions = useBaseForm().regions
  return null
}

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

const field = (label: string) =>
  Array.from(container.querySelectorAll('label'))
    .find((l) => l.textContent?.includes(label))!
    .querySelector('input')!

async function openRegions(url = URL_A, pattern = '(?<=kp-)\\d+') {
  await click('Šaltinis')
  await type(field('SVG nuoroda'), url)
  await act(async () => {
    jest.advanceTimersByTime(SVG_URL_DELAY_MS)
  })
  await type(field('Regionų šablonas'), pattern)
  await click('Peržiūra')
}

const rows = () =>
  Array.from(container.querySelectorAll('tbody tr'), (row) => [
    row.querySelector('th')?.textContent,
    row.querySelector('input')?.value,
  ])
const nameInput = (code: string) =>
  container.querySelector<HTMLInputElement>(
    `[aria-label="Regiono ${code} pavadinimas"]`
  )!
const status = () =>
  container.querySelector('.base__content [role="status"]')?.textContent

beforeEach(async () => {
  jest.useFakeTimers()
  spyOn(globalThis, 'fetch').mockImplementation((() =>
    Promise.resolve(new Response(SVG))) as unknown as typeof fetch)
  const RegionsWindow = regionsModule.RegionsWindow
  spyOn(regionsModule, 'RegionsWindow').mockImplementation(() => (
    <>
      <RegionsWindow />
      <RegionsProbe />
    </>
  ))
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

describe('RegionsWindow', () => {
  test('shows how many regions were found', async () => {
    await openRegions()

    expect(container.querySelector('section')?.getAttribute('aria-label')).toBe(
      'Peržiūra'
    )
    expect(status()).toBe('Rasta regionų: 2')
  })

  test('lists the code and name of each region in a scrollable table', async () => {
    await openRegions()

    expect(
      Array.from(container.querySelectorAll('thead th'), (h) => h.textContent)
    ).toEqual(['Kodas', 'Pavadinimas'])
    expect(rows()).toEqual([
      ['1', 'Nida'],
      ['2', '2'],
    ])
    expect(
      container.querySelector('.base-regions__scroll table')
    ).not.toBeNull()
  })

  test('says so when there are no regions, without a table', async () => {
    await openRegions(URL_A, 'nothing-\\d+')

    expect(status()).toBe('Rasta regionų: 0')
    expect(container.textContent).toContain('Pakeisk regionų šabloną')
    expect(container.querySelector('table')).toBeNull()
  })

  test('edits any name and keeps it between windows', async () => {
    await openRegions()
    await type(nameInput('2'), 'Juodkrantė ')

    await act(async () => stepBeside(container, -1).click())
    await act(async () => stepBeside(container, 1).click())

    expect(rows()).toEqual([
      ['1', 'Nida'],
      ['2', 'Juodkrantė '],
    ])
    expect(regions).toEqual([
      {code: '1', name: 'Nida', sourceName: 'Nida'},
      {code: '2', name: 'Juodkrantė', sourceName: '2'},
    ])
  })

  test('falls back to the name from the svg when a name is cleared', async () => {
    await openRegions()
    await type(nameInput('1'), '')

    expect(nameInput('1').value).toBe('')
    expect(nameInput('1').placeholder).toBe('Nida')
    expect(regions[0]).toEqual({code: '1', name: 'Nida', sourceName: 'Nida'})
  })

  test('drops the edits only once another svg gets its own', async () => {
    await openRegions()
    await type(nameInput('1'), 'Kitas')

    await openRegions(URL_B)
    expect(nameInput('1').value).toBe('Nida')
    await openRegions(URL_A)
    expect(nameInput('1').value).toBe('Kitas')

    await openRegions(URL_B)
    await type(nameInput('2'), 'Antras')
    await openRegions(URL_A)
    expect(rows()).toEqual([
      ['1', 'Nida'],
      ['2', '2'],
    ])
  })

  const outlines = () =>
    Array.from(container.querySelectorAll<SVGPathElement>('svg path'))
  const painted = () =>
    outlines().map((outline) =>
      (outline.getAttribute('class') ?? '').replace('base-regions__region', '')
    )
  const codeButton = (code: string) =>
    Array.from(
      container.querySelectorAll<HTMLButtonElement>('tbody button')
    ).find((button) => button.textContent === code)!
  const mouse = (target: Element, event: string) =>
    act(async () => {
      target.dispatchEvent(new MouseEvent(event, {bubbles: true}))
    })

  test('explains the page in the main area, without a side panel', async () => {
    await openRegions()
    const help = container.querySelector<HTMLDetailsElement>('details')!

    expect(help.open).toBe(true)
    expect(help.querySelector('summary')?.textContent).toBe('Pagalba')
    expect(help.textContent).toContain('Spustelk regioną žemėlapyje')
    expect(help.textContent).toContain('tamsiai vyšnine')
    expect(help.textContent).toContain('rausvai')
    expect(container.querySelector('.workspace__rail')).toBeNull()
  })

  test('draws the regions over the svg', async () => {
    await openRegions()
    const map = container.querySelector('.base-regions__canvas')!

    expect(map.getAttribute('viewBox')).toBe('0 0 10 10')
    expect(map.querySelector('image')?.getAttribute('href')).toBe(URL_A)
    expect(
      outlines().map((s) => [s.getAttribute('d'), s.getAttribute('transform')])
    ).toEqual([
      ['M0 0h1v1z', null],
      ['M1 1h1v1z', 'translate(2 0)'],
      ['M3 3h1v1z', null],
    ])
    expect(painted()).toEqual(['', '', ''])
  })

  test('keeps enclaves open by using the fill rule of the svg', async () => {
    await openRegions()

    expect(outlines().map((s) => s.getAttribute('fill-rule'))).toEqual([
      null,
      null,
      'evenodd',
    ])
  })

  test('scrolls to the name only as far as needed', async () => {
    await openRegions()
    const input = nameInput('2')
    const focus = spyOn(input, 'focus')
    const scroll = spyOn(input, 'scrollIntoView')

    await mouse(outlines()[2]!, 'click')

    expect(focus).toHaveBeenCalledWith({preventScroll: true})
    expect(scroll).toHaveBeenCalledWith({block: 'nearest'})
  })

  test('does not search the svg for regions again while typing', async () => {
    await openRegions()
    const search = spyOn(baseSvg, 'findOutlinesByRegex')

    await type(nameInput('2'), 'Antras')

    expect(search).not.toHaveBeenCalled()
  })

  test('zooms the map', async () => {
    await openRegions()
    await act(async () => {
      container
        .querySelector<HTMLButtonElement>('[aria-label="Artinti"]')!
        .click()
    })

    const map = container.querySelector<SVGSVGElement>('.base-regions__canvas')!
    expect(map.style.width).toBe('120%')
    expect(map.style.height).toBe('120%')
  })

  test('focuses the name and selects the clicked region', async () => {
    await openRegions()
    await mouse(outlines()[2]!, 'click')

    expect(document.activeElement).toBe(nameInput('2'))
    expect(painted()).toEqual(['', '', ' base-regions__region--selected'])
  })

  test('highlights a region while its code or outline is hovered', async () => {
    await openRegions()
    const hovered = ' base-regions__region--hovered'

    for (const target of [codeButton('1'), outlines()[1]!]) {
      await mouse(target, 'mouseover')
      expect(painted()).toEqual([hovered, hovered, ''])
      await mouse(target, 'mouseout')
      expect(painted()).toEqual(['', '', ''])
    }
  })

  test('selects a region by clicking its code, also while hovered', async () => {
    await openRegions()
    await mouse(codeButton('1'), 'mouseover')
    await mouse(codeButton('1'), 'click')
    const selected = ' base-regions__region--selected'

    expect(painted()).toEqual([selected, selected, ''])
    expect(codeButton('1').getAttribute('aria-pressed')).toBe('true')

    await mouse(codeButton('1'), 'mouseout')
    await mouse(codeButton('2'), 'click')
    expect(painted()).toEqual(['', '', selected])
    expect(codeButton('1').getAttribute('aria-pressed')).toBe('false')
  })
})
