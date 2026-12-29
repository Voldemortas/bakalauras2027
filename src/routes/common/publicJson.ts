import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {NO_STORE} from 'src/routes/common/responses.ts'

const ALLOW_ORIGIN_HEADER = 'Access-Control-Allow-Origin'
const ANY_ORIGIN = '*'

export function publicJson(req: Request, data: object | null): Response {
  if (!data) {
    const notFound = renderNotFound(req)
    notFound.headers.set(ALLOW_ORIGIN_HEADER, ANY_ORIGIN)
    return notFound
  }
  return Response.json(data, {
    headers: {
      [ALLOW_ORIGIN_HEADER]: ANY_ORIGIN,
      'Cache-Control': NO_STORE,
    },
  })
}
