import {cssHref, MAIN_CSS} from 'src/routes/common/cssHref.ts'
import {safe} from 'src/routes/common/defineRoutes.ts'
import type {Guard, PageEntry} from 'src/routes/common/pageConfig.ts'
import {any} from 'src/routes/common/pageHelpers.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {cssResponse} from 'src/routes/common/responses.ts'
import type {Routes} from 'src/routes/types.ts'

function guardedStylesheet(path: string, guard: Guard) {
  return safe(async (req) =>
    (await guard(req)) ? cssResponse(path) : renderNotFound()
  )
}

export function stylesheetRoutes(pages: PageEntry[]): Routes {
  const guards = new Map<string, Guard[]>([[MAIN_CSS, []]])
  for (const {css, guard} of pages) {
    for (const path of css) {
      guards.set(path, [...(guards.get(path) ?? []), guard])
    }
  }
  guards.set(MAIN_CSS, [() => true])

  return Object.fromEntries(
    Array.from(guards, ([path, pageGuards]) => [
      cssHref(path),
      {GET: guardedStylesheet(path, any(...pageGuards))},
    ])
  )
}
