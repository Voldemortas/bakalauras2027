import type {Routes} from 'src/routes/types.ts'

export type Guard = (req: Request) => boolean | Promise<boolean>

export type PageEntry = {
  component: string
  jsPathname: string
  guard: Guard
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
      const {component, jsPathname, guard} = value.page
      const existing = byName.get(jsPathname)
      if (!existing) {
        byName.set(jsPathname, value.page)
        return
      }
      if (existing.component !== component) {
        throw new Error(`Duplicate jsPathname: ${jsPathname}`)
      }
      if (existing.guard !== guard) {
        const first = existing.guard
        byName.set(jsPathname, {
          ...value.page,
          guard: async (req) => (await first(req)) || (await guard(req)),
        })
      }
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
