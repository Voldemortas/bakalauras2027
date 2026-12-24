import {describe, expect, test} from 'bun:test'
import {createRoot} from 'react-dom/client'
import {act} from 'react'
import Example from 'src/routes/example/Example.tsx'

describe('Example', () => {
  test('clicking increase counter increments the counter to 1', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(<Example minutes={2} />)
    })
    expect(container.querySelector('main button')).not.toBeNull()
    expect(container.textContent).toContain('counter: 0')
    expect(container.textContent).toContain('Bye bye')
    const button = container.querySelector('button')
    await act(async () => {
      button?.click()
    })
    expect(container.textContent).toContain('counter: 1')
  })

  test('renders odd minutes message', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(<Example minutes={3} />)
    })
    expect(container.textContent).toContain('Hello there')
  })
})
