import {isPageRouteHandler} from 'src/routes/common/pageConfig.ts'
import {renderInternalServerError} from 'src/routes/common/renderReact.tsx'
import type {RouteHandler, RouteValue, Routes} from 'src/routes/types.ts'

export function safe(handler: RouteHandler): RouteHandler {
  const wrapped: RouteHandler = async (req) => {
    try {
      return await handler(req)
    } catch (error) {
      console.error(error)
      return renderInternalServerError(req)
    }
  }
  return isPageRouteHandler(handler)
    ? Object.assign(wrapped, {page: handler.page})
    : wrapped
}

function wrap(value: RouteValue): RouteValue {
  if (value instanceof Response) return () => value.clone()
  if (typeof value === 'function') return safe(value)
  return Object.fromEntries(
    Object.entries(value).map(([method, handler]) => [
      method,
      handler instanceof Response ? () => handler.clone() : safe(handler),
    ])
  )
}

export function defineRoutes(routes: Routes): Routes {
  return Object.fromEntries(
    Object.entries(routes).map(([path, value]) => [path, wrap(value)])
  )
}
