import {importMap} from 'src/routes/common/importMap.ts'
import {cssHref, MAIN_CSS} from 'src/routes/common/cssHref.ts'

function safeJson(params: object): string {
  return JSON.stringify(params).replace(/</g, '\\u003c')
}

export function cssLink(href: string): string {
  return `<link rel="stylesheet" href="${href}" />`
}

export function inlineScript(script: string): string {
  return `<script type="module">${script.replace(/<\/script/gi, '<\\/script')}</script>`
}

export function renderHtml({
  params,
  viewer,
  script,
  body = '',
  css = [],
}: {
  params?: object
  viewer?: object
  script?: string
  body?: string
  css?: string[]
} = {}): string {
  const styles = [cssLink(cssHref(MAIN_CSS)), ...css.map(cssLink)].join('\n  ')
  const scripts = [
    viewer !== undefined
      ? `<script>globalThis.viewer = ${safeJson(viewer)}</script>`
      : undefined,
    params !== undefined
      ? `<script>globalThis.params = ${safeJson(params)}</script>`
      : undefined,
    script ? inlineScript(script) : undefined,
  ].filter((line): line is string => line !== undefined)

  return `<!doctype html>
<html lang="en">
<head>
  <meta charSet="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Bun + React</title>
  ${styles}
  ${importMap()}
</head>
<body>
  <div id="root">${body}</div>${scripts.length ? `\n  ${scripts.join('\n  ')}` : ''}
</body>
</html>`
}
