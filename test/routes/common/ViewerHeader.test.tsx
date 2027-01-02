import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {ViewerHeader} from 'src/routes/common/ViewerHeader.tsx'

const PATH = '/map/map00001'
let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

const render = ({
  path = PATH,
  linkPath,
  isDataOnly = false,
  embedTitle = 'Tarmės',
}: {
  path?: string
  linkPath?: string
  isDataOnly?: boolean
  embedTitle?: string
} = {}) =>
  act(async () =>
    root.render(
      <ViewerHeader
        path={path}
        linkPath={linkPath}
        isDataOnly={isDataOnly}
        embedTitle={embedTitle}
        lead={<p>meta</p>}
      >
        <h1>Pavadinimas</h1>
      </ViewerHeader>
    )
  )
const links = () =>
  Array.from(container.querySelectorAll('a'), (link) => [
    link.textContent,
    link.getAttribute('href'),
    link.target,
  ])
const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (node) => node.textContent === label
  )!
const click = (label: string) => act(async () => button(label).click())
const popup = () => container.querySelector('[role="dialog"]')
const field = (label: string) =>
  container.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!
const linkField = () => field('Tiesioginė nuoroda')
const codeField = () => field('Įterpti (iframe)')
const copyButtons = () =>
  Array.from(container.querySelectorAll('.share-popup button'))
const copy = (index: number) =>
  act(async () => (copyButtons()[index] as HTMLButtonElement).click())
const copyTexts = () => copyButtons().map((node) => node.textContent)
const urlOf = (path: string) => `${window.location.origin}${path}`
const iframeOf = (path: string, title = 'Tarmės') =>
  `<iframe src="${urlOf(path)}/embedded" width="100%" height="640" style="border:0;" loading="lazy" title="${title}"></iframe>`

test('shows what it is given', async () => {
  await render()

  expect(container.querySelector('h1')?.textContent).toBe('Pavadinimas')
  expect(container.textContent).toContain('meta')
  expect(popup()).toBeNull()
})

test('opens the SVG and the JSON in new tabs', async () => {
  await render()

  expect(links()).toEqual([
    ['SVG', `${PATH}/svg`, '_blank'],
    ['JSON', `${PATH}/json`, '_blank'],
  ])
})

test('shows the direct link and the iframe code in a popup', async () => {
  await render()

  await click('Dalintis')

  expect(popup()).not.toBeNull()
  expect(button('Dalintis').getAttribute('aria-expanded')).toBe('true')
  expect(linkField().value).toBe(urlOf(PATH))
  expect(linkField().readOnly).toBe(true)
  expect(codeField().value).toBe(iframeOf(PATH))
  expect(codeField().readOnly).toBe(true)

  await click('Dalintis')

  expect(popup()).toBeNull()
  expect(button('Dalintis').getAttribute('aria-expanded')).toBe('false')
})

test('links to the link path, but embeds the path', async () => {
  await render({linkPath: `${PATH}/reg00001`})
  await click('Dalintis')

  expect(linkField().value).toBe(urlOf(`${PATH}/reg00001`))
  expect(codeField().value).toBe(iframeOf(PATH))
})

test('closes the popup on Escape and returns to the button', async () => {
  await render()
  await click('Dalintis')
  linkField().focus()

  await act(async () => {
    linkField().dispatchEvent(
      new KeyboardEvent('keydown', {key: 'a', bubbles: true})
    )
  })
  expect(popup()).not.toBeNull()

  await act(async () => {
    linkField().dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})
    )
  })
  expect(popup()).toBeNull()
  expect(document.activeElement).toBe(button('Dalintis'))
})

test('closes the popup on a press outside of it only', async () => {
  await render()
  await click('Dalintis')
  const press = (node: Element) =>
    act(async () => {
      node.dispatchEvent(new Event('pointerdown', {bubbles: true}))
    })

  await press(linkField())
  expect(popup()).not.toBeNull()

  await press(container.querySelector('h1')!)
  expect(popup()).toBeNull()
})

test('closes the popup once the focus leaves it', async () => {
  await render()
  await click('Dalintis')
  const leaveFor = (next: Element | null) =>
    act(async () => {
      linkField().dispatchEvent(
        new FocusEvent('focusout', {bubbles: true, relatedTarget: next})
      )
    })

  await leaveFor(button('Dalintis'))
  await leaveFor(codeField())
  await leaveFor(null)
  expect(popup()).not.toBeNull()

  await leaveFor(container.querySelector('a'))
  expect(popup()).toBeNull()
})

test('escapes the title of the iframe', async () => {
  await render({embedTitle: 'a "b" <c> & d'})
  await click('Dalintis')

  expect(codeField().value).toBe(
    iframeOf(PATH, 'a &quot;b&quot; &lt;c> &amp; d')
  )
})

test('selects the whole field when it is focused', async () => {
  await render()
  await click('Dalintis')

  await act(async () => codeField().focus())

  expect(codeField().selectionStart).toBe(0)
  expect(codeField().selectionEnd).toBe(iframeOf(PATH).length)
})

test('copies each field and forgets it when the view changes', async () => {
  const writeText = spyOn(navigator.clipboard, 'writeText').mockImplementation(
    async () => {}
  )
  await render()
  await click('Dalintis')

  await copy(0)

  expect(writeText).toHaveBeenLastCalledWith(urlOf(PATH))
  expect(copyTexts()).toEqual(['Nukopijuota', 'Kopijuoti'])

  await copy(1)

  expect(writeText).toHaveBeenLastCalledWith(iframeOf(PATH))
  expect(copyTexts()).toEqual(['Kopijuoti', 'Nukopijuota'])

  await copy(0)
  expect(copyTexts()).toEqual(['Nukopijuota', 'Kopijuoti'])

  await render({path: '/map/map00002'})
  expect(linkField().value).toBe(urlOf('/map/map00002'))
  expect(copyTexts()).toEqual(['Kopijuoti', 'Kopijuoti'])
})

test('forgets what was copied once the popup is closed', async () => {
  spyOn(navigator.clipboard, 'writeText').mockImplementation(async () => {})
  await render()
  await click('Dalintis')
  await copy(0)

  await click('Dalintis')
  await click('Dalintis')

  expect(copyTexts()).toEqual(['Kopijuoti', 'Kopijuoti'])
})

test('selects the field when the clipboard is unavailable', async () => {
  spyOn(navigator.clipboard, 'writeText').mockImplementation(async () => {
    throw new Error('denied')
  })
  await render()
  await click('Dalintis')

  await copy(0)

  expect(copyTexts()).toEqual(['Kopijuoti', 'Kopijuoti'])
  expect(linkField().selectionEnd).toBe(urlOf(PATH).length)
})

test('offers only the JSON when nothing else can be shared', async () => {
  await render()
  await click('Dalintis')

  await render({path: '/similarity/map00001', isDataOnly: true})

  expect(links()).toEqual([['JSON', '/similarity/map00001/json', '_blank']])
  expect(container.querySelector('button')).toBeNull()
  expect(popup()).toBeNull()
})
