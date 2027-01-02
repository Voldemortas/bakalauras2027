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

    expect(
      container.querySelector('h1 .viewer-header__name-spoken')?.textContent
    ).toBe('Antraštė')
    expect(button('Antras').getAttribute('aria-current')).toBe('step')
    expect(button('Pirmas').hasAttribute('aria-current')).toBe(false)
    await act(async () => root.unmount())
  })

  test('ticks the filled steps on either side of the current one', async () => {
    const steps = STEPS.map((step) => ({...step, done: step.id !== 'a'}))
    const root = await render('b', () => {}, steps)

    expect(
      STEPS.map(({label}) => button(label).getAttribute('data-marker'))
    ).toEqual(['1', '2', '✓'])
    await act(async () => root.unmount())
  })

  test('shows the code only when there is one', async () => {
    const root = createRoot(container)
    const render = (code?: string) =>
      act(async () =>
        root.render(
          <StepBar
            code={code}
            title="A"
            steps={STEPS}
            current="a"
            onSelect={() => {}}
          />
        )
      )

    await render('K-1')
    expect(container.querySelector('.map-viewer__code')?.textContent).toBe(
      'K-1'
    )

    await render('')
    expect(container.querySelector('.map-viewer__code')).toBeNull()
    await act(async () => root.unmount())
  })

  test('selects a step directly', async () => {
    const onSelect = mock((_id: string) => {})
    const root = await render('b', onSelect)

    for (const text of ['Trečias', 'Pirmas']) {
      await act(async () => button(text).click())
    }

    expect(onSelect.mock.calls).toEqual([['c'], ['a']])
    await act(async () => root.unmount())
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
    const root = await render('a', () => {}, steps)

    expect(button('Antras').disabled).toBe(true)
    expect(button('Trečias').disabled).toBe(false)
    await act(async () => root.unmount())
  })
})
