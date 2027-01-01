import {describe, expect, test} from 'bun:test'
import {cssLink, inlineScript, renderHtml} from 'src/routes/common/html.ts'
import {importMap} from 'src/routes/common/importMap.ts'

describe('html helpers', () => {
  test('cssLink renders a stylesheet link', () => {
    expect(cssLink('/styles/main.css')).toBe(
      '<link rel="stylesheet" href="/styles/main.css" />'
    )
  })

  test('inlineScript wraps the script as a module script', () => {
    expect(inlineScript('console.log(1)')).toBe(
      '<script type="module">console.log(1)</script>'
    )
  })

  test('inlineScript escapes </script', () => {
    const out = inlineScript('a</script>b')
    expect(out).toContain('<script type="module">')
    expect(out).toContain('a<\\/script>b')
  })

  test('renderHtml with params and script', () => {
    const html = renderHtml({
      params: {page: 'landing'},
      script: 'console.log(1)',
    })
    expect(html).toContain('globalThis.params = {"page":"landing"}')
    expect(html).toContain('<script type="module">console.log(1)</script>')
  })

  test('renderHtml omits the params script when params is undefined', () => {
    const html = renderHtml({})
    expect(html).not.toContain('globalThis.params')
  })

  test('renderHtml emits an explicit empty params object', () => {
    const html = renderHtml({params: {}})
    expect(html).toContain('globalThis.params = {}')
  })

  test('renderHtml includes extra stylesheets without blank lines', () => {
    const html = renderHtml({css: ['/login/login.css', '/extra.css']})
    expect(html).toContain(
      '<link rel="stylesheet" href="/styles/main.css" />\n  <link rel="stylesheet" href="/login/login.css" />\n  <link rel="stylesheet" href="/extra.css" />'
    )
    expect(html).not.toContain('\n\n')
  })

  test('renderHtml output has no blank lines', () => {
    const html = renderHtml({params: {page: 'x'}, script: 'y'})
    expect(html).not.toContain('\n\n')
  })

  test('renderHtml with no arguments renders the shell', () => {
    const html = renderHtml()
    expect(html).toContain('<!doctype html>')
    expect(html).not.toContain('globalThis.params')
    expect(html).not.toContain('<script type="module">')
  })

  test('renderHtml marks the page as Lithuanian', () => {
    expect(renderHtml()).toContain('<html lang="lt">')
  })

  test('renderHtml titles the tab with the site name only by default', () => {
    expect(renderHtml()).toContain('<title>Kalbinių žemėlapių sistema</title>')
  })

  test('renderHtml puts the page name before the site name', () => {
    expect(renderHtml({title: 'Prisijungimas'})).toContain(
      '<title>Prisijungimas – Kalbinių žemėlapių sistema</title>'
    )
  })

  test('renderHtml escapes the page name', () => {
    const html = renderHtml({title: '</title><script>'})
    expect(html).toContain('<title>&lt;/title&gt;&lt;script&gt; – ')
  })

  test('safeJson escapes < as \\u003c', () => {
    const html = renderHtml({params: {x: '<div>'}})
    expect(html).toContain('\\u003cdiv>')
  })

  test('importMap includes esm.sh entries', () => {
    const html = importMap()
    expect(html).toContain('https://esm.sh/react@19.3.1')
    expect(html).toContain(
      'https://esm.sh/react-dom@19.3.1/client?external=react'
    )
  })
})
