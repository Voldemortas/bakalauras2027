import {afterEach, beforeEach, expect, test} from 'bun:test'
import {act, useState} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {useHashTab} from 'src/routes/common/useHashTab.ts'

type Tab = 'first' | 'second' | 'third'

let root: Root
let current: Tab
let select: (tab: Tab) => void
let selected: Tab[]

function Probe({available}: {available: Tab[]}) {
  const [tab, setTab] = useState<Tab>('first')
  current = tab
  select = setTab
  useHashTab(tab, available, (next) => {
    selected.push(next)
    setTab(next)
  })
  return null
}

const render = (available: Tab[] = ['first', 'second']) =>
  act(async () => root.render(<Probe available={available} />))

const visit = (hash: string) =>
  act(async () => {
    window.history.replaceState(null, '', hash)
    window.dispatchEvent(new Event('hashchange'))
  })

beforeEach(() => {
  selected = []
  root = createRoot(document.createElement('div'))
})

afterEach(async () => {
  await act(async () => root.unmount())
})

test('writes the current tab after the hash', async () => {
  await render()
  expect(window.location.hash).toBe('#first')

  await act(async () => select('second'))
  expect(window.location.hash).toBe('#second')
})

test('does not add history entries', async () => {
  await render()
  const {length} = window.history

  await act(async () => select('second'))

  expect(window.history.length).toBe(length)
})

test('opens the tab of the address', async () => {
  window.history.replaceState(null, '', '#second')
  await render()

  expect(current).toBe('second')
  expect(window.location.hash).toBe('#second')
})

test('follows a changed hash', async () => {
  await render()
  await visit('#second')

  expect(current).toBe('second')
})

test('does not select the tab which is already open', async () => {
  await render()

  await visit('#first')

  expect(selected).toEqual([])
})

test.each(['#third', '#nothing', '#'])(
  'puts back the current tab instead of %s',
  async (hash) => {
    await render()
    await visit(hash)

    expect(current).toBe('first')
    expect(window.location.hash).toBe('#first')
  }
)

test('uses what is available at the time of the change', async () => {
  await render()
  await render(['first', 'third'])
  await visit('#third')

  expect(current).toBe('third')
})

test('stops listening when removed', async () => {
  await render()
  await act(async () => root.unmount())
  await visit('#second')

  expect(window.location.hash).toBe('#second')
  expect(current).toBe('first')
})

function Disabled() {
  useHashTab<Tab>(
    'first',
    ['first', 'second'],
    (tab) => selected.push(tab),
    false
  )
  return null
}

test('leaves the address alone when disabled', async () => {
  window.history.replaceState(null, '', '#second')
  await act(async () => root.render(<Disabled />))
  await visit('#nothing')

  expect(window.location.hash).toBe('#nothing')
  expect(selected).toEqual([])
})
