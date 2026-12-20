import {expect, mock, test} from 'bun:test'
import {assertBuildSuccess, clientScript} from 'src/build.ts'

test('clientScript is the built bundle', () => {
  expect(clientScript).toContain('createRoot')
  expect(clientScript).toContain('react-dom/client')
  expect(clientScript).not.toContain('react.element')
  expect(clientScript).not.toContain('__CLIENT_INTERNALS')
})

test('the generated client entry registers every page', async () => {
  const entry = await Bun.file('out/client-entry.jsx').text()
  expect(entry).toContain('import Page0 from "src/routes/landing/Landing.tsx"')
  expect(entry).toContain('import Page1 from "src/routes/example/Example.tsx"')
  expect(entry).toContain('"landing": Page0')
  expect(entry).toContain('"example": Page1')
})

test('assertBuildSuccess throws on a failed build', () => {
  const errorMock = mock(() => {})
  const original = console.error
  console.error = errorMock as typeof console.error
  try {
    expect(() => assertBuildSuccess({success: false, logs: ['boom']})).toThrow(
      'Failed to build client scripts'
    )
    expect(errorMock).toHaveBeenCalled()
  } finally {
    console.error = original
  }
})
