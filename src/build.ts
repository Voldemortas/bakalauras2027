import {pageName} from 'src/routes/common/pageName.ts'
import {routes} from 'src/routes/routes.ts'

const entryPath = 'out/client-entry.jsx'

const imports: string[] = []
const pageEntries: string[] = []

const components = Array.from(
  new Set(
    Object.values(routes).flatMap((methods) =>
      Object.values(methods).map((route) => route.component)
    )
  )
)

components.forEach((component, index) => {
  const alias = `Page${index}`
  imports.push(`import ${alias} from ${JSON.stringify(component)}`)
  pageEntries.push(`  ${JSON.stringify(pageName(component))}: ${alias},`)
})

const importLines = imports.join('\n')
const pageEntryLines = pageEntries.join('\n')

const clientEntry = `import {createRoot} from 'react-dom/client'
${importLines}

const pages = {
${pageEntryLines}
}

const {page, ...componentParams} = globalThis.params

const Page = pages[page]
if (!Page) {
  throw new Error('Unknown page: ' + page)
}

createRoot(document.getElementById('root')).render(<Page {...componentParams} />)
`

await Bun.write(entryPath, clientEntry)

export function assertBuildSuccess(build: {success: boolean; logs: unknown}) {
  if (!build.success) {
    console.error(build.logs)
    throw new Error('Failed to build client scripts')
  }
}

const build = await Bun.build({
  entrypoints: [entryPath],
  outdir: 'out',
  naming: 'client.js',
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

export const clientScript = await Bun.file('out/client.js').text()
