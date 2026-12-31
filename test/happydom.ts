import {GlobalRegistrator} from '@happy-dom/global-registrator'
import {afterEach} from 'bun:test'

const originalFetch = globalThis.fetch

if (!GlobalRegistrator.isRegistered) {
  GlobalRegistrator.register()
}

// Happy DOM overrides fetch; keep the real fetch for e2e/server tests.
globalThis.fetch = originalFetch

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

afterEach(() => {
  window.location.hash = ''
})
