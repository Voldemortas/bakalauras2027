import {describe, expect, test} from 'bun:test'
import {createRoot} from 'react-dom/client'
import {act} from 'react'
import {GlobalRegistrator} from '@happy-dom/global-registrator'
import Landing from 'src/routes/landing/Landing.tsx'

if (!GlobalRegistrator.isRegistered) {
  GlobalRegistrator.register()
}

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

describe('Landing', () => {
  test('clicking the toggle switches off to on', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    await act(async () => {
      root.render(<Landing />)
    })
    expect(container.textContent).toContain('off')
    const button = container.querySelector('button')
    await act(async () => {
      button?.click()
    })
    expect(container.textContent).toContain('on')
  })
})
