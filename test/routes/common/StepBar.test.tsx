import {afterEach, describe, expect, mock, test} from 'bun:test'
import {act} from 'react'
import {createRoot} from 'react-dom/client'
import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'

const STEPS = [
  {id: 'a', label: 'Pirmas'},
  {id: 'b', label: 'Antras'},
  {id: 'c', label: 'Trečias'},
]

const container = document.createElement('div')

async function render(
  current: string,
  onSelect: (id: string) => void,
  steps: Step<string>[] = STEPS
) {
  const root = createRoot(container)
  await act(async () => {
    root.render(
      <StepBar
        title="Antraštė"
        steps={steps}
        current={current}
        onSelect={onSelect}
      />
    )
  })
  return root
}

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (b) => b.textContent === text
  )!

afterEach(() => {
  container.innerHTML = ''
})

describe('StepBar', () => {
  test('shows the title and numbered steps, marking the current one', async () => {
    const root = await render('b', () => {})

    expect(container.querySelector('h1')?.textContent).toBe('Antraštė')
    expect(button('2. Antras').getAttribute('aria-current')).toBe('step')
    expect(button('1. Pirmas').hasAttribute('aria-current')).toBe(false)
    await act(async () => root.unmount())
  })

  test('shows the full title on hover', async () => {
    const root = await render('a', () => {})

    expect(container.querySelector('h1')?.getAttribute('title')).toBe(
      'Antraštė'
    )
    await act(async () => root.unmount())
  })

  test('selects a step directly, backwards and forwards', async () => {
    const onSelect = mock((_id: string) => {})
    const root = await render('b', onSelect)

    for (const text of ['3. Trečias', 'Atgal', 'Pirmyn']) {
      await act(async () => button(text).click())
    }

    expect(onSelect.mock.calls).toEqual([['c'], ['a'], ['c']])
    await act(async () => root.unmount())
  })

  test('disables paging past either end', async () => {
    const first = await render('a', () => {})
    expect(button('Atgal').disabled).toBe(true)
    expect(button('Pirmyn').disabled).toBe(false)
    await act(async () => first.unmount())

    const last = await render('c', () => {})
    expect(button('Atgal').disabled).toBe(false)
    expect(button('Pirmyn').disabled).toBe(true)
    await act(async () => last.unmount())
  })

  test('shows what is given next to the steps', async () => {
    const root = createRoot(container)
    await act(async () =>
      root.render(
        <StepBar title="A" steps={STEPS} current="a" onSelect={() => {}}>
          <span className="extra">Papildomai</span>
        </StepBar>
      )
    )

    expect(container.querySelector('.step-bar > .extra')).not.toBeNull()
    await act(async () => root.unmount())
  })

  test('cannot open a disabled step', async () => {
    const steps = STEPS.map((step) => ({...step, disabled: step.id === 'b'}))
    const onSelect = mock((_id: string) => {})

    const first = await render('a', onSelect, steps)
    expect(button('2. Antras').disabled).toBe(true)
    expect(button('Pirmyn').disabled).toBe(true)
    await act(async () => first.unmount())

    const last = await render('c', onSelect, steps)
    expect(button('Atgal').disabled).toBe(true)
    expect(button('3. Trečias').disabled).toBe(false)
    await act(async () => last.unmount())
  })
})
