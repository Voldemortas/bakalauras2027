import {
  afterEach,
  beforeEach,
  describe,
  expect,
  spyOn,
  test,
  mock,
} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import BaseEdit from 'src/routes/base/BaseEdit.tsx'
import {draft} from 'test/routes/base/draft.ts'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path id="kp-1" d="M0 0h1v1z"/><path id="kp-2" d="M3 3h1v1z"/>
</svg>`

let container: HTMLDivElement
let root: Root
let sent: unknown[]

beforeEach(async () => {
  sent = []
  spyOn(globalThis, 'fetch').mockImplementation((async (
    _: string,
    init?: RequestInit
  ) => {
    if (init?.method !== 'PUT') return new Response(SVG)
    sent.push(JSON.parse(init.body as string))
    return new Response(null, {status: 204})
  }) as unknown as typeof fetch)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () =>
    root.render(<BaseEdit id="base0001" base={draft} userMapCount={0} />)
  )
  await act(async () => Bun.sleep(400))
  await click('3. Legenda')
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (b) => b.textContent === text
  )!
const click = (text: string) => act(async () => button(text).click())

const mouse = async (type: string, clientX = 0, clientY = 0) => {
  const map = container.querySelector<SVGSVGElement>('.base-legend__canvas')!
  map.getBoundingClientRect = () =>
    ({left: 0, top: 0, width: 100, height: 100}) as DOMRect
  await act(async () => {
    map.dispatchEvent(new MouseEvent(type, {bubbles: true, clientX, clientY}))
  })
}
const clickMap = (clientX: number, clientY: number) =>
  mouse('click', clientX, clientY)

const preview = () => {
  const rect = container.querySelector('.base-legend__preview')
  return (
    rect &&
    ['x', 'y', 'width', 'height'].map((key) => Number(rect.getAttribute(key)))
  )
}
const save = async () => {
  await click('4. Išsaugojimas')
  await click('Išsaugoti')
}

describe('legend window', () => {
  test('starts without a selection', () => {
    expect(preview()).toBeNull()
    expect(button('Visas žemėlapis').disabled).toBe(true)
  })

  test('frames the map itself', () => {
    const border = container.querySelector('.base-legend__border')!

    expect(
      ['x', 'y', 'width', 'height'].map((name) => border.getAttribute(name))
    ).toEqual(['0', '0', '100', '100'])
  })

  test('previews the area while choosing the second corner', async () => {
    await mouse('mousemove', 30, 30)
    expect(preview()).toBeNull()

    await clickMap(60, 70)
    await mouse('mousemove', 10, 20)
    expect(preview()).toEqual([10, 20, 50, 50])

    await mouse('mouseout')
    expect(preview()).toBeNull()
  })

  test('keeps the marked area on the map and saves it', async () => {
    await clickMap(60, 70)
    await clickMap(10, 20)
    await mouse('mouseout')

    expect(preview()).toEqual([10, 20, 50, 50])
    await save()
    expect(sent).toEqual([
      {
        ...draft,
        legendArea: [
          {x: 60, y: 70},
          {x: 10, y: 20},
        ],
      },
    ])
  })

  test('returns to the whole map', async () => {
    await clickMap(60, 70)
    await clickMap(10, 20)

    await click('Visas žemėlapis')

    expect(preview()).toBeNull()
    await save()
    expect(sent).toEqual([draft])
  })

  test('saves special characters and explains where to find them', async () => {
    const input = container.querySelector<HTMLInputElement>(
      '[aria-label="Specialieji rašmenys"]'
    )!
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    )!.set!
    await act(async () => {
      setter.call(input, '◌̀ æ')
      input.dispatchEvent(new Event('input', {bubbles: true}))
    })

    expect(container.querySelector('a')?.getAttribute('href')).toBe(
      'https://en.wikipedia.org/wiki/Combining_character'
    )
    await save()
    expect(sent).toEqual([{...draft, specialCharacters: '◌̀ æ'}])
  })
})
