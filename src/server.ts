import {renderRoutes} from 'src/routes/common/defineRoutes.ts'
import {renderHtml} from 'src/routes/common/html.ts'
import {renderStatic} from 'src/routes/common/renderReact.tsx'
import {cssResponse, htmlResponse} from 'src/routes/common/responses.ts'
import NotFound from 'src/routes/404/NotFound.tsx'
import {routes} from 'src/routes/routes.ts'

const server = Bun.serve({
  routes: {
    ...renderRoutes(routes),
    '/styles/main.css': {
      GET: () => cssResponse('src/styles/main.css'),
    },
    '/assets/base.svg': {
      GET: () =>
        new Response(Bun.file('geo/base.svg'), {
          headers: {'Content-Type': 'image/svg+xml; charset=utf-8'},
        }),
    },
  },

  fetch() {
    return htmlResponse(renderHtml({body: renderStatic(NotFound)}), 404)
  },

  port: Number(Bun.env.port) || 3000,
})

console.log(`Server running on port ${server.port}`)
