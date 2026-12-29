import {expect, mock, test} from 'bun:test'
import {assertBuildSuccess} from 'src/build.ts'
import {pageEntries} from 'src/routes/pages.ts'

const pages = pageEntries

test('build outputs a client module per page', async () => {
  for (const {component, jsPathname} of pages.filter(({isBare}) => !isBare)) {
    const client = await Bun.file(`out/client/${jsPathname}.js`).text()
    const exportName = component
      .split('/')
      .at(-1)!
      .replace(/\.tsx$/, '')
    expect(client).toContain(`withLayout(${exportName})`)
  }
})

test('the generated client entries wrap page components in the layout', async () => {
  for (const {component, jsPathname} of pages.filter(({isBare}) => !isBare)) {
    const entry = await Bun.file(`out/entries/${jsPathname}.js`).text()
    expect(entry).toContain(`import Page from ${JSON.stringify(component)}`)
    expect(entry).toContain('export default withLayout(Page)')
  }
})

test('bare pages are built without the layout', async () => {
  const bare = pages.filter(({isBare}) => isBare)

  expect(bare.map(({jsPathname}) => jsPathname)).toEqual([
    'groupembedded',
    'regionembedded',
    'mapembedded',
  ])
  for (const {jsPathname} of bare) {
    const entry = await Bun.file(`out/entries/${jsPathname}.js`).text()
    expect(entry).not.toContain('withLayout')
  }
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
