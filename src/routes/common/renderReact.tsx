import type {ComponentType} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import InternalServerError from 'src/routes/500/InternalServerError.tsx'
import NotFound from 'src/routes/404/NotFound.tsx'
import {renderHtml} from 'src/routes/common/html.ts'
import type {
  Guard,
  PageEntry,
  PageRouteHandler,
} from 'src/routes/common/pageConfig.ts'
import {pageName} from 'src/routes/common/pageName.ts'
import {htmlResponse} from 'src/routes/common/responses.ts'
import {cssHref} from 'src/routes/common/cssHref.ts'

export type RenderReactOptions = {
  jsPathname?: string
  guard?: Guard
  params?: object | ((req: Request) => object | null | Promise<object | null>)
  css?: string[]
}

export function renderStatic(Component: ComponentType): string {
  return renderToStaticMarkup(<Component />)
}

export function renderNotFound(): Response {
  return htmlResponse(renderHtml({body: renderStatic(NotFound)}), 404)
}

export function renderInternalServerError(): Response {
  return htmlResponse(
    renderHtml({body: renderStatic(InternalServerError)}),
    500
  )
}

export function renderReact(
  component: string,
  {
    jsPathname = pageName(component),
    guard = () => true,
    params,
    css = [],
  }: RenderReactOptions = {}
): PageRouteHandler {
  const script = [
    "import {createRoot} from 'react-dom/client'",
    "import {jsx} from 'react/jsx-runtime'",
    `import Page from '/client/${jsPathname}.js'`,
    "createRoot(document.getElementById('root')).render(jsx(Page, globalThis.params ?? {}))",
  ].join('\n')

  const handler = async (req: Request): Promise<Response> => {
    if (!(await guard(req))) {
      return renderNotFound()
    }
    const resolved = typeof params === 'function' ? await params(req) : params
    if (resolved === null) {
      return renderNotFound()
    }
    return htmlResponse(
      renderHtml({params: resolved, script, css: css.map(cssHref)})
    )
  }

  const page: PageEntry = {component, jsPathname, guard, css}
  return Object.assign(handler, {page})
}
