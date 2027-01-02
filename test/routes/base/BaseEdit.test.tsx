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
import BaseEdit from 'src/routes/base/BaseEdit.tsx'
import * as baseSvg from 'src/routes/base/parseBaseSvg.ts'
import {draft} from 'test/routes/base/draft.ts'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>`

let container: HTMLDivElement
let root: Root

const click = (text: string) =>
  act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((b) => b.textContent === text)!
      .click()
  )
const values = (selector: string) =>
  Array.from(
    container.querySelectorAll<HTMLInputElement>(selector),
    (input) => input.value
  )

function warnsOnLeave() {
  const event = new Event('beforeunload', {cancelable: true})
  window.dispatchEvent(event)
  return event.defaultPrevented
}

beforeEach(async () => {
  spyOn(globalThis, 'fetch').mockImplementation(
    (async () => new Response(SVG)) as unknown as typeof fetch
  )
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root.render(<BaseEdit id="abc12345" base={draft} userMapCount={0} />)
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

describe('BaseEdit', () => {
  test('shows the saved points and region names', async () => {
    expect(container.querySelector('h1')?.textContent).toBe(
      'Redaguojama: Lietuva'
    )
    expect(values('.point-list__item input')).toEqual(['A', 'B', 'C'])

    await click('2. Peržiūra')
    expect(values('.base-regions__input')).toEqual(['Nida', 'Juodkrantė'])
  })

  test('offers no way to change the svg, the regex or region codes', async () => {
    const fields = () =>
      Array.from(container.querySelectorAll('input'), (input) =>
        input.getAttribute('aria-label')
      )

    expect(fields()).toEqual([1, 2, 3].map((n) => `${n} taško aprašymas`))
    await click('2. Peržiūra')

    expect(fields()).toEqual([1, 2].map((n) => `Regiono ${n} pavadinimas`))
    expect(
      Array.from(
        container.querySelectorAll('.base-regions__code'),
        (cell) => cell.textContent
      )
    ).toEqual(['1', '2'])
  })

  test('lists the regions even when the svg cannot be loaded', async () => {
    spyOn(globalThis, 'fetch').mockImplementation(
      (async () => new Response('', {status: 404})) as unknown as typeof fetch
    )
    await act(async () => root.unmount())
    root = createRoot(container)
    await act(async () => {
      root.render(<BaseEdit id="abc12345" base={draft} userMapCount={0} />)
    })
    await click('2. Peržiūra')

    expect(values('.base-regions__input')).toEqual(['Nida', 'Juodkrantė'])
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      'Nepavyko įkelti SVG.'
    )
    expect(container.querySelector('.base-regions__map')).toBeNull()
    expect(container.textContent).not.toContain('šabloną')
  })

  test('does not warn about leaving an untouched page', () => {
    expect(warnsOnLeave()).toBe(false)
  })
})

describe('BaseEdit saving', () => {
  let requests: {url: string; method?: string; body: string}[]
  let respond: () => Promise<Response>
  let confirmed: boolean
  let questions: string[]

  beforeEach(() => {
    requests = []
    questions = []
    confirmed = true
    respond = async () => new Response(null, {status: 204})
    spyOn(window, 'confirm').mockImplementation((question) => {
      questions.push(question!)
      return confirmed
    })
    spyOn(globalThis, 'fetch').mockImplementation((async (
      url: string,
      init?: RequestInit
    ) => {
      requests.push({url, method: init!.method, body: init!.body as string})
      return respond()
    }) as unknown as typeof fetch)
  })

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

  const button = (text: string) =>
    Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === text
    )!
  const field = (label: string) =>
    Array.from(container.querySelectorAll('label'))
      .find((l) => l.textContent?.includes(label))!
      .querySelector('input')!
  const byLabel = (label: string) =>
    container.querySelector<HTMLInputElement>(`[aria-label="${label}"]`)!
  const alert = () => container.querySelector('[role="alert"]')?.textContent
  const success = () =>
    container.querySelector('.save-bar__status[role="status"]')?.textContent
  const sent = () => JSON.parse(requests.at(-1)!.body)
  const points = () => values('.point-list__item input')
  const removeFirstPoint = () =>
    act(async () => byLabel('Šalinti 1 tašką').click())

  test('does not search the svg for regions again while typing', async () => {
    await click('2. Peržiūra')
    const search = spyOn(baseSvg, 'findOutlinesByCodes')

    await type(byLabel('Regiono 1 pavadinimas'), 'Preila')

    expect(search).not.toHaveBeenCalled()
  })

  async function save() {
    await click('4. Išsaugojimas')
    await click('Išsaugoti')
  }

  async function replaceFirstPoint() {
    await click('1. Kalibravimas')
    await removeFirstPoint()
    const map = container.querySelector('.base-calibration__canvas')!
    spyOn(map, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 10,
      height: 10,
    } as DOMRect)
    await act(async () => {
      map.dispatchEvent(
        new MouseEvent('click', {bubbles: true, clientX: 7, clientY: 8})
      )
    })
    await type(byLabel('3 taško aprašymas'), 'D')
  }

  async function renderUsedBy(userMapCount: number) {
    await act(async () => {
      root.render(
        <BaseEdit id="abc12345" base={draft} userMapCount={userMapCount} />
      )
    })
  }

  test('sends the changes and says they were saved', async () => {
    await click('2. Peržiūra')
    await type(byLabel('Regiono 1 pavadinimas'), 'Preila')
    await click('4. Išsaugojimas')
    await type(byLabel('Pavadinimas'), 'Latvija')
    await act(async () => field('Paskelbtas').click())
    expect(warnsOnLeave()).toBe(true)

    await click('Išsaugoti')

    expect(requests.map(({url, method}) => [method, url])).toEqual([
      ['PUT', '/base/abc12345'],
    ])
    expect(sent()).toEqual({
      ...draft,
      name: 'Latvija',
      isPublished: false,
      regions: [{code: '1', name: 'Preila'}, draft.regions[1]],
    })
    expect(success()).toBe('Išsaugota.')
    expect(document.title).toBe('Latvija – Kalbinių žemėlapių sistema')
    expect(button('Išsaugoti').disabled).toBe(false)
    expect(warnsOnLeave()).toBe(false)

    await act(async () => field('Paskelbtas').click())
    expect(success()).toBe('Neišsaugoti pakeitimai.')
    expect(warnsOnLeave()).toBe(true)
  })

  test('edits the name inside the summary table', async () => {
    await click('4. Išsaugojimas')

    expect(byLabel('Pavadinimas').closest('.base-save__summary')).not.toBeNull()
    expect(container.querySelectorAll('input[type="text"]')).toHaveLength(1)
  })

  test('falls back to the last saved name of a region', async () => {
    await click('2. Peržiūra')
    await type(byLabel('Regiono 1 pavadinimas'), 'Preila')
    await save()
    await click('2. Peržiūra')
    await type(byLabel('Regiono 1 pavadinimas'), '')

    expect(byLabel('Regiono 1 pavadinimas').placeholder).toBe('Preila')
    expect(warnsOnLeave()).toBe(false)
  })

  test('brings the saved points back', async () => {
    expect(button('Atkurti taškus').disabled).toBe(true)

    await removeFirstPoint()
    expect(points()).toEqual(['B', 'C'])
    await click('Atkurti taškus')

    expect(points()).toEqual(['A', 'B', 'C'])
    expect(button('Atkurti taškus').disabled).toBe(true)
    expect(warnsOnLeave()).toBe(false)
  })

  test('warns before changing points which user maps rely on', async () => {
    await renderUsedBy(2)
    await replaceFirstPoint()
    confirmed = false
    await save()

    expect(questions).toEqual([
      'Pakeisti kalibravimo taškai, o šį pagrindą naudojančių vartotojų žemėlapių yra: 2. Ar tikrai išsaugoti?',
    ])
    expect(requests).toEqual([])

    confirmed = true
    await click('Išsaugoti')
    expect(sent().points.at(-1)).toEqual({label: 'D', x: 7, y: 8})

    await click('Išsaugoti')
    expect(questions).toHaveLength(2)
  })

  test.each([
    ['no user map uses the base', 0],
    ['the points are unchanged', 2],
  ])('saves without asking when %s', async (_, userMapCount) => {
    await renderUsedBy(userMapCount)
    if (!userMapCount) await replaceFirstPoint()
    await save()

    expect(questions).toEqual([])
    expect(requests).toHaveLength(1)
  })

  test('keeps the window of the address while saving', async () => {
    respond = () => new Promise(() => {})
    await save()

    await act(async () => {
      window.history.replaceState(null, '', '#regions')
      window.dispatchEvent(new Event('hashchange'))
    })

    expect(window.location.hash).toBe('#save')
    expect(container.querySelector('[aria-current="step"]')?.textContent).toBe(
      '4. Išsaugojimas'
    )
  })

  test('saves from any window and stays there', async () => {
    await click('2. Peržiūra')
    await type(byLabel('Regiono 1 pavadinimas'), 'Preila')
    expect(success()).toBe('Neišsaugoti pakeitimai.')

    await click('Išsaugoti')

    expect(requests).toHaveLength(1)
    expect(success()).toBe('Išsaugota.')
    expect(values('.base-regions__input')).toEqual(['Preila', 'Juodkrantė'])
  })

  test('says what is missing on any window', async () => {
    await removeFirstPoint()

    expect(button('Išsaugoti').disabled).toBe(true)
    expect(container.querySelector('.save-bar__problems')?.textContent).toBe(
      'Reikia dar taškų: 1.'
    )
  })

  test('locks the window while saving', async () => {
    respond = () => new Promise(() => {})
    await click('Išsaugoti')

    expect(
      container.querySelector('.base__content')!.hasAttribute('inert')
    ).toBe(true)
  })

  test('says when saving fails and keeps warning', async () => {
    respond = async () => Response.json({errors: ['Blogai.']}, {status: 400})
    await click('4. Išsaugojimas')
    await type(byLabel('Pavadinimas'), 'Latvija')
    await click('Išsaugoti')

    expect(alert()).toBe('Nepavyko išsaugoti. Blogai.')
    expect(success()).toBeUndefined()
    expect(warnsOnLeave()).toBe(true)
  })
})

describe('BaseEdit tabs in the address', () => {
  test('writes and follows the hash', async () => {
    expect(window.location.hash).toBe('#calibration')

    await click('2. Peržiūra')
    expect(window.location.hash).toBe('#regions')

    await act(async () => {
      window.history.replaceState(null, '', '#save')
      window.dispatchEvent(new Event('hashchange'))
    })
    expect(container.querySelector('[aria-current="step"]')?.textContent).toBe(
      '4. Išsaugojimas'
    )
  })
})
