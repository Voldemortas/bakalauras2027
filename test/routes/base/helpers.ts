import type {Database} from 'bun:sqlite'
import {createSession} from 'src/routes/login/auth.ts'
import {routes} from 'src/routes/pages.ts'

type Handler = (req: Request) => Promise<Response>

export function request(username?: string, extra: object = {}): Request {
  const cookie = username ? `session=${createSession(username)}` : ''
  return {
    headers: new Map([['cookie', cookie]]),
    ...extra,
  } as unknown as Request
}

export function send(
  path: keyof typeof routes,
  method: 'GET' | 'PUT' | 'DELETE',
  req: Request
): Promise<Response> {
  return (routes[path] as Record<string, Handler>)[method]!(req)
}

export async function paramsOf(response: Response) {
  const html = await response.text()
  return JSON.parse(/globalThis\.params = (.*)<\/script>/.exec(html)![1]!)
}

export function addUserMap(db: Database, id: string, baseId: string) {
  db.query(
    `INSERT INTO user_maps (id, name, map_base, map_photo_url, transform, alignment_points, edited_at)
     VALUES (?, 'Map', ?, 'photo.png', '{}', '[]', 0)`
  ).run(id, baseId)
}
