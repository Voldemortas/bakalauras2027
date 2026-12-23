import {renderRoutes} from 'src/routes/common/defineRoutes.ts'
import {renderHtml} from 'src/routes/common/html.ts'
import {renderStatic} from 'src/routes/common/renderReact.tsx'
import {
  cssResponse,
  htmlResponse,
  svgResponse,
} from 'src/routes/common/responses.ts'
import NotFound from 'src/routes/404/NotFound.tsx'
import {routes} from 'src/routes/routes.ts'
import {handleLoginPost} from 'src/routes/login/login.ts'

const rendered = renderRoutes(routes)

const server = Bun.serve({
  routes: {
    ...rendered,
    '/login': {
      ...rendered['/login'],
      POST: handleLoginPost,
    },
    '/styles/main.css': {
      GET: () => cssResponse('src/styles/main.css'),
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

  fetch() {
    return htmlResponse(renderHtml({body: renderStatic(NotFound)}), 404)
  },

  port: Number(Bun.env.port) || 3000,
})

console.log(`Server running on port ${server.port}`)
