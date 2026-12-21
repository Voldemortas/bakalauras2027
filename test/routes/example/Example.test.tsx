import {describe, expect, test} from 'bun:test'
import {createRoot} from 'react-dom/client'
import {act} from 'react'
import {GlobalRegistrator} from '@happy-dom/global-registrator'
import Example from 'src/routes/example/Example.tsx'

if (!GlobalRegistrator.isRegistered) {
  GlobalRegistrator.register()
}

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

describe('Example', () => {
  test('clicking increase counter increments the counter to 1', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(<Example minutes={2} />)
    })
    expect(container.textContent).toContain('counter: 0')
    const button = container.querySelector('button')
    await act(async () => {
      button?.click()
    })
    expect(container.textContent).toContain('counter: 1')
  })
})
