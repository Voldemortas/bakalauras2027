import type {PageEntry} from 'src/routes/common/pageConfig.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import type {RouteHandler} from 'src/routes/types.ts'

export function clientBundle(pages: PageEntry[]): RouteHandler {
  const pagesByJsPathname = new Map(
    pages.map((page) => [page.jsPathname, page])
  )

  return async (req) => {
    const name = req.params.file?.replace(/\.js$/, '') ?? ''
    const page = pagesByJsPathname.get(name)
    if (!page || !(await page.guard(req))) return renderNotFound()

    return new Response(Bun.file(`out/client/${page.jsPathname}.js`), {
      headers: {
        'Content-Type': 'text/javascript; charset=utf-8',
        'Cache-Control': 'private, no-store',
      },
    })
  }
}
