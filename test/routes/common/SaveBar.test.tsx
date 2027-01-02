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

const button = () => container.querySelector('button')!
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

  test('is disabled while saving', async () => {
    await render({isSaving: true, hasUnsavedChanges: true})

    expect(button().disabled).toBe(true)
    expect(button().textContent).toBe('Saugoma…')
    expect(status()).toBeNull()
  })

  test.each([
    [{isSaved: true}, 'status', 'Išsaugota.'],
    [{hasUnsavedChanges: true}, 'status', 'Neišsaugoti pakeitimai.'],
    [
      {isSaved: true, hasUnsavedChanges: true},
      'status',
      'Neišsaugoti pakeitimai.',
    ],
    [{error: 'Blogai.', hasUnsavedChanges: true}, 'alert', 'Blogai.'],
  ])('tells the state %o', async (props, role, text) => {
    await render(props)

    expect(status()?.getAttribute('role')).toBe(role)
    expect(status()?.textContent).toBe(text)
  })
})
