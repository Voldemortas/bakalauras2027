import {describe, expect, test} from 'bun:test'
import {createRoot} from 'react-dom/client'
import {act} from 'react'
import Landing from 'src/routes/landing/Landing.tsx'

describe('Landing', () => {
  test('clicking the toggle switches off to on', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(<Landing />)
    })
    expect(container.querySelector('main button')).not.toBeNull()
    expect(container.textContent).toContain('off')
    const button = container.querySelector('button')
    await act(async () => {
      button?.click()
    })
    expect(container.textContent).toContain('on')
  })
})
