import {afterEach, describe, expect, mock, test} from 'bun:test'
import {act, type ComponentProps} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {SaveBar} from 'src/routes/common/SaveBar.tsx'

const container = document.createElement('div')
let root: Root

async function render(props: Partial<ComponentProps<typeof SaveBar>> = {}) {
  root = createRoot(container)
  await act(async () => {
    root.render(
      <SaveBar
        problems={[]}
        isSaving={false}
        isSaved={false}
        hasUnsavedChanges={false}
        error=""
        onSave={() => {}}
        {...props}
      />
    )
  })
}

const button = () =>
  container.querySelector<HTMLButtonElement>('.save-bar__button')!
const status = () => container.querySelector('.save-bar__status')
const problems = () =>
  Array.from(
    container.querySelectorAll('.save-bar__problems li'),
    (item) => item.textContent
  )

afterEach(async () => {
  await act(async () => root.unmount())
})

describe('SaveBar', () => {
  test('saves when nothing is missing', async () => {
    const onSave = mock(() => {})
    await render({onSave})

    await act(async () => button().click())

    expect(button().textContent).toBe('Išsaugoti')
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(status()).toBeNull()
    expect(problems()).toEqual([])
    expect(button().hasAttribute('aria-describedby')).toBe(false)
  })

  test('is disabled and says what is missing', async () => {
    await render({problems: ['Vienas.', 'Du.']})

    expect(button().disabled).toBe(true)
    expect(problems()).toEqual(['Vienas.', 'Du.'])
    const described = button().getAttribute('aria-describedby')!
    expect(container.querySelector(`[id="${described}"]`)?.textContent).toBe(
      'Vienas.Du.'
    )
  })

  test('shows what is missing only when asked', async () => {
    await render({problems: ['Vienas.', 'Du.']})
    const toggle =
      container.querySelector<HTMLButtonElement>('.save-bar__toggle')!
    const list = () =>
      container.querySelector<HTMLUListElement>('.save-bar__problems')!

    expect(toggle.textContent).toBe('Trūksta: 2')
    expect(list().hidden).toBe(true)

    await act(async () => toggle.click())
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(list().hidden).toBe(false)

    await act(async () => toggle.click())
    expect(list().hidden).toBe(true)
  })

  test('forgets the open list once nothing is missing', async () => {
    const toggle = () =>
      container.querySelector<HTMLButtonElement>('.save-bar__toggle')!
    const update = (problems: string[]) =>
      act(async () =>
        root.render(
          <SaveBar
            problems={problems}
            isSaving={false}
            isSaved={false}
            hasUnsavedChanges={false}
            error=""
            onSave={() => {}}
          />
        )
      )
    await render({problems: ['Vienas.']})
    await act(async () => toggle().click())

    await update([])
    await update(['Du.'])

    expect(toggle().getAttribute('aria-expanded')).toBe('false')
  })

  test('closes the list on Escape and on a press outside', async () => {
    await render({problems: ['Vienas.']})
    document.body.appendChild(container)
    const toggle =
      container.querySelector<HTMLButtonElement>('.save-bar__toggle')!

    await act(async () => toggle.click())
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))
    })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')

    await act(async () => toggle.click())
    await act(async () => {
      document.body.dispatchEvent(new Event('pointerdown', {bubbles: true}))
    })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    container.remove()
  })

  test('is disabled while saving', async () => {
    await render({isSaving: true, hasUnsavedChanges: true})

    expect(button().disabled).toBe(true)
    expect(button().textContent).toBe('Saugoma…')
    expect(status()).toBeNull()
  })

  test.each([
    [{isSaved: true}, 'status', 'Išsaugota'],
    [{hasUnsavedChanges: true}, 'status', 'Neišsaugota'],
    [{isSaved: true, hasUnsavedChanges: true}, 'status', 'Neišsaugota'],
    [{error: 'Blogai.', hasUnsavedChanges: true}, 'alert', 'Blogai.'],
  ])('tells the state %o', async (props, role, text) => {
    await render(props)

    expect(status()?.getAttribute('role')).toBe(role)
    expect(status()?.textContent).toBe(text)
  })
})
