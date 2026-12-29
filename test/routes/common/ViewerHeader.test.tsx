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

const render = (path = PATH, isDataOnly = false, embedTitle = 'Tarmės') =>
  act(async () =>
    root.render(
      <ViewerHeader
        path={path}
        isDataOnly={isDataOnly}
        embedTitle={embedTitle}
        meta={<p>meta</p>}
      >
        <h1>Pavadinimas</h1>
      </ViewerHeader>
    )
  )
const links = () =>
  Array.from(container.querySelectorAll('a'), (link) =>
    link.getAttribute('href')
  )
const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (node) =>
      node.textContent === label || node.getAttribute('aria-label') === label
  )!
const click = (label: string) => act(async () => button(label).click())
const code = () => container.querySelector('textarea')
const iframeOf = (path: string, title = 'Tarmės') =>
  `<iframe src="${window.location.origin}${path}/embedded.html" width="100%" height="640" style="border:0;" loading="lazy" title="${title}"></iframe>`

test('shows what it is given', async () => {
  await render()

  expect(container.querySelector('h1')?.textContent).toBe('Pavadinimas')
  expect(container.textContent).toContain('meta')
  expect(container.textContent).not.toContain('Eksportuoti')
})

test('opens the view, the SVG and the JSON in new tabs', async () => {
  await render()

  expect(links()).toEqual([
    `${PATH}/view`,
    `${PATH}/generated.svg`,
    `${PATH}/data.json`,
  ])
  expect(
    Array.from(container.querySelectorAll('a'), (link) => link.target)
  ).toEqual(['_blank', '_blank', '_blank'])
})

test('shows the iframe code and hides it again', async () => {
  await render()
  expect(code()).toBeNull()

  await click('Įterpti (iframe)')

  expect(code()!.value).toBe(iframeOf(PATH))
  expect(code()!.readOnly).toBe(true)
  expect(button('Įterpti (iframe)').getAttribute('aria-expanded')).toBe('true')

  await click('Įterpti (iframe)')
  expect(code()).toBeNull()

  await click('Įterpti (iframe)')
  await click('Uždaryti')
  expect(code()).toBeNull()
})

test('escapes the title of the iframe', async () => {
  await render(PATH, false, 'a "b" <c> & d')
  await click('Įterpti (iframe)')

  expect(code()!.value).toBe(iframeOf(PATH, 'a &quot;b&quot; &lt;c> &amp; d'))
})

test('selects the whole code when it is focused', async () => {
  await render()
  await click('Įterpti (iframe)')

  await act(async () => code()!.focus())

  expect(code()!.selectionStart).toBe(0)
  expect(code()!.selectionEnd).toBe(iframeOf(PATH).length)
})

test('copies the code and forgets it when the view changes', async () => {
  const writeText = spyOn(navigator.clipboard, 'writeText').mockImplementation(
    async () => {}
  )
  await render()
  await click('Įterpti (iframe)')

  await click('Kopijuoti kodą')

  expect(writeText).toHaveBeenCalledWith(iframeOf(PATH))
  expect(button('Nukopijuota')).toBeDefined()

  await render('/map/map00002')
  expect(code()!.value).toBe(iframeOf('/map/map00002'))
  expect(button('Kopijuoti kodą')).toBeDefined()
})

test('selects the code when the clipboard is unavailable', async () => {
  spyOn(navigator.clipboard, 'writeText').mockImplementation(async () => {
    throw new Error('denied')
  })
  await render()
  await click('Įterpti (iframe)')

  await click('Kopijuoti kodą')

  expect(button('Nukopijuota')).toBeUndefined()
  expect(code()!.selectionEnd).toBe(iframeOf(PATH).length)
})

test('offers only the JSON when nothing else can be shared', async () => {
  await render()
  await click('Įterpti (iframe)')

  await render('/group/map00001', true)

  expect(links()).toEqual(['/group/map00001/data.json'])
  expect(container.querySelector('button')).toBeNull()
  expect(code()).toBeNull()
})
