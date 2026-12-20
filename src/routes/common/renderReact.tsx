import type {ComponentType} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import InternalServerError from 'src/routes/500/InternalServerError.tsx'
import {renderHtml} from 'src/routes/common/html.ts'
import {htmlResponse} from 'src/routes/common/responses.ts'

export function renderStatic(Component: ComponentType): string {
  return renderToStaticMarkup(<Component />)
}

export function renderReact<T extends object>(
  script: string,
  getParams?: (req: Request) => Promise<T> | T
): (req: Request) => Promise<Response> {
  return async (req: Request): Promise<Response> => {
    try {
      const params = getParams ? await getParams(req) : undefined

      return htmlResponse(renderHtml({params, script}))
    } catch (error) {
      console.error(error)

      return htmlResponse(
        renderHtml({body: renderStatic(InternalServerError)}),
        500
      )
    }
  }
}
