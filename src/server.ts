import 'src/build.ts'
import {setDatabase} from 'src/db/connection.ts'
import {DATABASE_PATH, openDatabase} from 'src/db/database.ts'
import {safe} from 'src/routes/common/defineRoutes.ts'
import type {PageEntry} from 'src/routes/common/pageConfig.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {cssResponse, svgResponse} from 'src/routes/common/responses.ts'
import {ensureAdmin} from 'src/routes/login/admin.ts'
import {removeExpiredSessions} from 'src/routes/login/auth.ts'
import {pageEntries, routes} from 'src/routes/pages.ts'

const db = await openDatabase(Bun.env.dbPath || DATABASE_PATH)
try {
  await ensureAdmin(db, Bun.env)
} catch (error) {
  console.error((error as Error).message)
  process.exit(1)
}
setDatabase(db)
removeExpiredSessions()

const pagesByJsPathname = new Map<string, PageEntry>(
  pageEntries.map((page) => [page.jsPathname, page])
)

const server = Bun.serve({
  routes: {
    ...routes,
    '/styles/main.css': {
      GET: () => cssResponse('src/styles/main.css'),
    },
    '/common/zoom.css': {
      GET: () => cssResponse('src/routes/common/zoom.css'),
    },
    '/base/base.css': {
      GET: () => cssResponse('src/routes/base/base.css'),
    },
    '/login/login.css': {
      GET: () => cssResponse('src/routes/login/login.css'),
    },
    '/upload/upload.css': {
      GET: () => cssResponse('src/routes/upload/upload.css'),
    },
    '/client/:file': {
      GET: safe(async (req) => {
        const name = req.params.file?.replace(/\.js$/, '') ?? ''
        const page = pagesByJsPathname.get(name)
        if (!page || !(await page.guard(req))) return renderNotFound()

        return new Response(Bun.file(`out/client/${page.jsPathname}.js`), {
          headers: {
            'Content-Type': 'text/javascript; charset=utf-8',
            'Cache-Control': 'private, no-store',
          },
        })
      }),
    },
    '/assets/base.svg': {
      GET: () => svgResponse('geo/base.svg'),
    },
    '/assets/map.svg': {
      GET: () => svgResponse('artifacts/map.svg'),
    },
    '/assets/points.json': {
      GET: async () => {
        const toml = await Bun.file('artifacts/points.toml').text()
        const parsed = Bun.TOML.parse(toml) as {
          point?: {id: string; x: number; y: number; name: string}[]
        }
        return Response.json(parsed.point ?? [])
      },
    },
  },

  fetch(req: Request) {
    const url = new URL(req.url)
    if (url.pathname !== '/' && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.replace(/\/+$/, '') || '/'
      return Response.redirect(url.href, 301)
    }
    return renderNotFound()
  },

  port: Number(Bun.env.port) || 3000,
})

console.log(`Server running on port ${server.port}`)
