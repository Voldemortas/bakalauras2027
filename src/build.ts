import {CLIENT_DIR, ENTRIES_DIR} from 'src/routes/common/outputDirs.ts'
import {pageEntries} from 'src/routes/pages.ts'

const pages = pageEntries

await Bun.write(`${ENTRIES_DIR}/.keep`, '')

const entrypoints: string[] = []
for (const {component, jsPathname, isBare} of pages) {
  const entryPath = `${ENTRIES_DIR}/${jsPathname}.js`
  await Bun.write(
    entryPath,
    [
      `import Page from ${JSON.stringify(component)}`,
      ...(isBare
        ? ['export default Page']
        : [
            "import {withLayout} from 'src/routes/common/Layout.tsx'",
            'export default withLayout(Page)',
          ]),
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
  outdir: CLIENT_DIR,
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
