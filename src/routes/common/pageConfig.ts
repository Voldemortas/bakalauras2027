import type {Routes} from 'src/routes/types.ts'

export type Guard = (req: Request) => boolean | Promise<boolean>

export type PageEntry = {
  component: string
  jsPathname: string
  guard: Guard
  css: string[]
  isBare?: boolean
}

export type PageRouteHandler = ((req: Request) => Promise<Response>) & {
  page: PageEntry
}

export function isPageRouteHandler(value: unknown): value is PageRouteHandler {
  return typeof value === 'function' && 'page' in value
}

export function collectPages(routes: Routes): PageEntry[] {
  const byName = new Map<string, PageEntry>()

  const visit = (value: unknown) => {
    if (isPageRouteHandler(value)) {
      const {component, jsPathname, guard, css} = value.page
      const existing = byName.get(jsPathname)
      if (!existing) {
        byName.set(jsPathname, value.page)
        return
      }
      if (existing.component !== component) {
        throw new Error(`Duplicate jsPathname: ${jsPathname}`)
      }
      const first = existing.guard
      byName.set(jsPathname, {
        ...existing,
        guard:
          first === guard
            ? guard
            : async (req) => (await first(req)) || (await guard(req)),
        css: [...new Set([...existing.css, ...css])],
      })
      return
    }
    if (value instanceof Response || typeof value === 'function') return
    if (value && typeof value === 'object') {
      Object.values(value).forEach(visit)
    }
  }

  Object.values(routes).forEach(visit)
  return Array.from(byName.values())
}
