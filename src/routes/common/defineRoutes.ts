import {clientScript} from 'src/build.ts'
import {pageName} from 'src/routes/common/pageName.ts'
import {renderReact} from 'src/routes/common/renderReact.tsx'
import type {PageRoute} from 'src/routes/types.ts'

export function renderRoutes(
  routes: Record<string, Record<string, PageRoute>>
) {
  return Object.fromEntries(
    Object.entries(routes).map(([path, methods]) => [
      path,
      Object.fromEntries(
        Object.entries(methods).map(([method, route]) => [
          method,
          renderReact(clientScript, async (req: Request) => ({
            page: pageName(route.component),
            ...(await route.getParams?.(req)),
          })),
        ])
      ),
    ])
  )
}
