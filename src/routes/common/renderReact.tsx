import type {ComponentType} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import InternalServerError from 'src/routes/500/InternalServerError.tsx'
import NotFound from 'src/routes/404/NotFound.tsx'
import {renderHtml} from 'src/routes/common/html.ts'
import {Layout} from 'src/routes/common/Layout.tsx'
import {getViewer} from 'src/routes/common/viewer.ts'
import type {
  Guard,
  PageEntry,
  PageRouteHandler,
} from 'src/routes/common/pageConfig.ts'
import {pageName} from 'src/routes/common/pageName.ts'
import {htmlResponse} from 'src/routes/common/responses.ts'
import {cssHref} from 'src/routes/common/cssHref.ts'

const PLACEHOLDER_ORIGIN = 'http://localhost'

export type RenderReactOptions<Params extends object = object> = {
  jsPathname?: string
  guard?: Guard
  params?: Params | ((req: Request) => Params | null | Promise<Params | null>)
  title?: string | ((params: Params) => string)
  css?: string[]
  isBare?: boolean
}

export function renderStatic(Component: ComponentType): string {
  return renderToStaticMarkup(<Component />)
}

function renderErrorPage(
  Page: ComponentType,
  title: string,
  status: number,
  req?: Request
): Response {
  const path = req ? new URL(req.url, PLACEHOLDER_ORIGIN).pathname : ''
  const {role} = getViewer(req)
  const body = renderStatic(() => (
    <Layout role={role} path={path}>
      <Page />
    </Layout>
  ))
  return htmlResponse(renderHtml({title, body}), status)
}

export function renderNotFound(req?: Request): Response {
  return renderErrorPage(NotFound, 'Puslapis nerastas', 404, req)
}

export function renderInternalServerError(req?: Request): Response {
  return renderErrorPage(InternalServerError, 'Įvyko klaida', 500, req)
}

export function renderReact<Params extends object>(
  component: string,
  {
    jsPathname = pageName(component),
    guard = () => true,
    params,
    title,
    css = [],
    isBare,
  }: RenderReactOptions<Params> = {}
): PageRouteHandler {
  const script = [
    "import {createRoot} from 'react-dom/client'",
    "import {jsx} from 'react/jsx-runtime'",
    `import Page from '/client/${jsPathname}.js'`,
    "createRoot(document.getElementById('root')).render(jsx(Page, globalThis.params ?? {}))",
  ].join('\n')

  const handler = async (req: Request): Promise<Response> => {
    if (!(await guard(req))) {
      return renderNotFound(req)
    }
    const resolved = typeof params === 'function' ? await params(req) : params
    if (resolved === null) {
      return renderNotFound(req)
    }
    return htmlResponse(
      renderHtml({
        title: typeof title === 'function' ? title(resolved as Params) : title,
        params: resolved,
        viewer: isBare ? undefined : getViewer(req),
        script,
        css: css.map(cssHref),
      })
    )
  }

  const page: PageEntry = {
    component,
    jsPathname,
    guard,
    css,
    ...(isBare && {isBare}),
  }
  return Object.assign(handler, {page})
}
