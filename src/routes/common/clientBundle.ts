import type {PageEntry} from 'src/routes/common/pageConfig.ts'
import {CLIENT_DIR} from 'src/routes/common/outputDirs.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {contentTypes, NO_STORE} from 'src/routes/common/responses.ts'
import type {RouteHandler} from 'src/routes/types.ts'

export function clientBundle(pages: PageEntry[]): RouteHandler {
  const pagesByJsPathname = new Map(
    pages.map((page) => [page.jsPathname, page])
  )

  return async (req) => {
    const name = req.params.file?.replace(/\.js$/, '') ?? ''
    const page = pagesByJsPathname.get(name)
    if (!page || !(await page.guard(req))) return renderNotFound()

    return new Response(Bun.file(`${CLIENT_DIR}/${page.jsPathname}.js`), {
      headers: {
        'Content-Type': contentTypes.js,
        'Cache-Control': NO_STORE,
      },
    })
  }
}
