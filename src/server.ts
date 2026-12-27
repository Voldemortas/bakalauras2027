import 'src/build.ts'
import {setDatabase} from 'src/db/connection.ts'
import {DATABASE_PATH, openDatabase} from 'src/db/database.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {svgResponse} from 'src/routes/common/responses.ts'
import {ensureAdmin} from 'src/routes/login/admin.ts'
import {removeExpiredSessions} from 'src/routes/login/auth.ts'
import {routes} from 'src/routes/pages.ts'

const db = await openDatabase(Bun.env.dbPath || DATABASE_PATH)
try {
  await ensureAdmin(db, Bun.env)
} catch (error) {
  console.error((error as Error).message)
  process.exit(1)
}
setDatabase(db)
removeExpiredSessions()

const server = Bun.serve({
  routes: {
    ...routes,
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
