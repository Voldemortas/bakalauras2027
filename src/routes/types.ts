export type BunRequest = Request & {
  params: Record<string, string>
}
export type BunResponse = Response | undefined | null

export type PageRoute = {
  component: string
  getParams?: (
    req: Request
  ) => Record<string, unknown> | Promise<Record<string, unknown>>
}

export type RouteMethods = Record<string, PageRoute>
