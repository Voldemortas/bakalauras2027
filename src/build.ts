import {pageEntries} from 'src/routes/pages.ts'

const pages = pageEntries

await Bun.write('out/entries/.keep', '')

const entrypoints: string[] = []
for (const {component, jsPathname} of pages) {
  const entryPath = `out/entries/${jsPathname}.js`
  await Bun.write(
    entryPath,
    [
      `import Page from ${JSON.stringify(component)}`,
      "import {withLayout} from 'src/routes/common/Layout.tsx'",
      'export default withLayout(Page)',
      '',
    ].join('\n')
  )
  entrypoints.push(entryPath)
}

export function assertBuildSuccess(build: {success: boolean; logs: unknown}) {
  if (!build.success) {
    console.error(build.logs)
    throw new Error('Failed to build client scripts')
  }
}

const build = await Bun.build({
  entrypoints,
  outdir: 'out/client',
  naming: '[name].js',
  target: 'browser',
  format: 'esm',
  external: [
    'react',
    'react-dom',
    'react-dom/client',
    'react/jsx-runtime',
    'scheduler',
  ],
  splitting: false,
  minify: Bun.env.NODE_ENV === 'production',
})

assertBuildSuccess(build)
