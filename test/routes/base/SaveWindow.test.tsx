import {tickedSteps} from '../../tickedSteps.ts'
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
import {SVG_URL_DELAY_MS} from 'src/routes/base/useBaseForm.tsx'

const URL_A = 'https://example.com/a.svg'
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
  <path id="kp-1" data-name="Nida" d="M0 0h1v1z"/>
  <path id="kp-2" d="M3 3h1v1z"/>
</svg>`

let container: HTMLDivElement
let root: Root
let respond: () => Promise<Response>
let posts: {url: string; init: RequestInit}[]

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
const click = (text: string) => act(async () => button(text).click())
const field = (label: string) =>
  Array.from(container.querySelectorAll('label'))
    .find((l) => l.textContent?.includes(label))!
    .querySelector('input')!
const summary = () =>
  Array.from(container.querySelectorAll('dt'), (term) => [
    term.textContent,
    term.nextElementSibling?.textContent,
  ])
const problems = () =>
  Array.from(
    container.querySelectorAll('.save-bar__problems li'),
    (item) => item.textContent
  )
const alert = () => container.querySelector('[role="alert"]')?.textContent

function warnsOnLeave() {
  const event = new Event('beforeunload', {cancelable: true})
  window.dispatchEvent(event)
  return event.defaultPrevented
}

async function chooseSource(name = 'Lietuva') {
  await type(field('SVG nuoroda'), URL_A)
  await act(async () => {
    jest.advanceTimersByTime(SVG_URL_DELAY_MS)
  })
  await type(field('Pavadinimas'), name)
  await type(field('Regionų šablonas'), '(?<=kp-)\\d+')
}

async function calibrate() {
  await click('Kalibravimas')
  const map = container.querySelector<SVGSVGElement>(
    '.base-calibration__canvas'
  )!
  spyOn(map, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 100,
    height: 100,
  } as DOMRect)
  for (const [index, label] of ['A', 'B', 'C'].entries()) {
    await act(async () => {
      map.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          clientX: 10 * (index + 1),
          clientY: 20,
        })
      )
    })
    await type(
      container.querySelector<HTMLInputElement>(
        `[aria-label="${index + 1} taško aprašymas"]`
      )!,
      label
    )
  }
}

async function complete() {
  await chooseSource()
  await calibrate()
  await click('Išsaugojimas')
}

beforeEach(async () => {
  jest.useFakeTimers()
  posts = []
  respond = async () => Response.json({id: 'abc12345'}, {status: 201})
  spyOn(globalThis, 'fetch').mockImplementation((async (
    url: string,
    init?: RequestInit
  ) => {
    if (init?.method !== 'POST') return new Response(SVG)
    posts.push({url, init})
    return respond()
  }) as unknown as typeof fetch)
  spyOn(window.location, 'assign').mockImplementation(() => {})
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

describe('SaveWindow', () => {
  test('summarises what is going to be saved', async () => {
    await complete()

    expect(container.querySelector('h2')?.textContent).toBe('Išsaugojimas')
    expect(summary()).toEqual([
      ['Pavadinimas', 'Lietuva'],
      ['SVG nuoroda', URL_A],
      ['Regionų', '2'],
      ['Kalibravimo taškų', '3'],
      ['Legendos sritis', 'Visas žemėlapis'],
      ['Specialieji rašmenys', '–'],
    ])
    expect(problems()).toEqual([])
    expect(button('Išsaugoti').disabled).toBe(false)
  })

  test('disables saving and says what is missing', async () => {
    await chooseSource('')
    await type(field('Regionų šablonas'), 'none-\\d+')
    await click('Išsaugojimas')

    expect(summary()[0]).toEqual(['Pavadinimas', '–'])
    expect(problems()).toEqual([
      'Įrašyk pavadinimą.',
      'Nerasta nė vieno regiono.',
      'Reikia dar taškų: 3.',
    ])
    expect(button('Išsaugoti').disabled).toBe(true)
  })

  test('offers saving from the first window and says what is missing', () => {
    expect(button('Išsaugoti').disabled).toBe(true)
    expect(problems()).toContain('Įrašyk pavadinimą.')
    expect(warnsOnLeave()).toBe(false)
  })

  test('cannot save while the preview is broken', async () => {
    await complete()
    await click('Šaltinis')
    await act(async () => {
      container
        .querySelector('.base-source__preview')!
        .dispatchEvent(new Event('error'))
    })

    expect(button('Išsaugoti').disabled).toBe(true)
    expect(problems()).toEqual(['Nepavyko parodyti SVG.'])
  })

  test('is published by default and remembers being unchecked', async () => {
    await complete()
    const published = () => field('Paskelbtas')
    expect(published().checked).toBe(true)

    await act(async () => published().click())
    await act(async () => stepBeside(container, -1).click())
    await act(async () => stepBeside(container, 1).click())

    expect(published().checked).toBe(false)
  })

  test('sends the base and takes the user to its preview', async () => {
    await complete()
    await click('Peržiūra')
    await type(
      container.querySelector<HTMLInputElement>(
        '[aria-label="Regiono 2 pavadinimas"]'
      )!,
      'Juodkrantė'
    )
    await click('Išsaugojimas')
    await click('Išsaugoti')

    expect(posts).toHaveLength(1)
    expect(posts[0]!.url).toBe('/base/new')
    expect(JSON.parse(posts[0]!.init.body as string)).toEqual({
      name: 'Lietuva',
      svgUrl: URL_A,
      isPublished: true,
      legendArea: null,
      specialCharacters: '',
      regions: [
        {code: '1', name: 'Nida'},
        {code: '2', name: 'Juodkrantė'},
      ],
      points: [
        {label: 'A', x: 1, y: 2},
        {label: 'B', x: 2, y: 2},
        {label: 'C', x: 3, y: 2},
      ],
    })
    expect(window.location.assign).toHaveBeenCalledWith('/base/abc12345')
  })

  test('locks the windows and the save button while saving', async () => {
    respond = () => new Promise(() => {})
    await complete()
    await click('Išsaugoti')

    const locked = [
      'Šaltinis',
      'Kalibravimas',
      'Peržiūra',
      'Legenda',
      'Išsaugojimas',
      'Saugoma…',
    ]
    expect(locked.map((text) => button(text).disabled)).toEqual(
      locked.map(() => true)
    )
    expect(field('Paskelbtas').disabled).toBe(true)
    expect(posts).toHaveLength(1)

    await act(async () => {
      window.history.replaceState(null, '', '#source')
      window.dispatchEvent(new Event('hashchange'))
    })
    expect(window.location.hash).toBe('#save')
    expect(button('Išsaugojimas').getAttribute('aria-current')).toBe('step')
  })

  test('forgets the saving error once the data changes', async () => {
    respond = async () => new Response('', {status: 500})
    await complete()
    await click('Išsaugoti')

    await act(async () => stepBeside(container, -1).click())
    await act(async () => stepBeside(container, 1).click())
    expect(alert()).toBe('Nepavyko išsaugoti.')

    await act(async () => field('Paskelbtas').click())
    expect(alert()).toBeUndefined()

    await click('Išsaugoti')
    await click('Šaltinis')
    await type(field('Pavadinimas'), 'Latvija')
    await click('Išsaugojimas')
    expect(alert()).toBeUndefined()
  })

  test.each([
    [
      async () => Response.json({errors: ['Blogai.']}, {status: 400}),
      'Nepavyko išsaugoti. Blogai.',
    ],
    [async () => new Response('<html>', {status: 500}), 'Nepavyko išsaugoti.'],
    [
      async () => {
        throw new TypeError('offline')
      },
      'Nepavyko išsaugoti.',
    ],
  ])('says when saving fails and allows retrying', async (fail, message) => {
    respond = fail
    await complete()
    await click('Išsaugoti')

    expect(alert()).toBe(message)
    expect(button('Išsaugoti').disabled).toBe(false)
    expect(window.location.assign).not.toHaveBeenCalled()
  })

  test.each(['SVG nuoroda', 'Pavadinimas', 'Regionų šablonas'])(
    'warns about leaving once "%s" is filled in',
    async (label) => {
      await type(field(label), 'a')
      expect(warnsOnLeave()).toBe(true)

      await type(field(label), '')
      expect(warnsOnLeave()).toBe(false)
    }
  )

  test('ticks only the steps which are filled in', async () => {
    expect(tickedSteps(container)).toEqual([])

    await chooseSource()
    await click('Legenda')
    expect(tickedSteps(container)).toEqual(['Šaltinis'])

    await calibrate()
    await click('Išsaugojimas')
    expect(tickedSteps(container)).toEqual(['Šaltinis', 'Kalibravimas'])
  })

  test('does not warn when leaving after a successful save', async () => {
    let warned: boolean | undefined
    spyOn(window.location, 'assign').mockImplementation(() => {
      warned = warnsOnLeave()
    })
    await complete()
    expect(warnsOnLeave()).toBe(true)

    await click('Išsaugoti')

    expect(warned).toBe(false)
  })

  test('keeps warning when saving fails', async () => {
    respond = async () => new Response('', {status: 500})
    await complete()
    await click('Išsaugoti')

    expect(warnsOnLeave()).toBe(true)
  })
})
