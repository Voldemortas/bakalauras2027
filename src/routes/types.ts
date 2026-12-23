export type BunRequest = Request & {
  params: Record<string, string>
}
export type BunResponse = Response | undefined | null

export type RouteHandler = (req: BunRequest) => Response | Promise<Response>
export type RouteValue =
  Response | RouteHandler | Record<string, Response | RouteHandler>
export type Routes = Record<string, RouteValue>
