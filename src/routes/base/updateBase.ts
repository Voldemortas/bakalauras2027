import {getDatabase} from 'src/db/connection.ts'
import {hasRole} from 'src/routes/common/pageHelpers.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import type {BunRequest} from 'src/routes/types.ts'
import {baseProblems, parseBaseDraft, type BaseDraft} from './baseDraft.ts'

function rejected(errors: string[]): Response {
  return Response.json({errors}, {status: 400})
}

function updateBase(
  id: string,
  {name, isPublished, regions, points, legendArea, specialCharacters}: BaseDraft
) {
  const db = getDatabase()
  const rename = db.query(
    'UPDATE regions SET name = ? WHERE map_base = ? AND code = ?'
  )
  db.transaction(() => {
    db.query(
      `UPDATE map_bases SET name = ?, calibration_points = ?, is_published = ?,
        legend_area = ?, special_characters = ? WHERE id = ?`
    ).run(
      name,
      JSON.stringify(points),
      Number(isPublished),
      legendArea && JSON.stringify(legendArea),
      specialCharacters,
      id
    )
    for (const region of regions) rename.run(region.name, id, region.code)
  })()
}

function isSameSource(
  id: string,
  {svgUrl, regions}: BaseDraft,
  savedUrl: string
) {
  const codes = getDatabase()
    .query<{code: string}, [string]>(
      'SELECT code FROM regions WHERE map_base = ?'
    )
    .all(id)
    .map(({code}) => code)
  const sent = new Set(regions.map(({code}) => code))
  return (
    svgUrl === savedUrl &&
    regions.length === codes.length &&
    codes.every((code) => sent.has(code))
  )
}

export async function handleBasePut(req: Request): Promise<Response> {
  if (!(await hasRole('admin')(req))) return renderNotFound()

  const id = (req as BunRequest).params.id!
  const base = getDatabase()
    .query<{svg_url: string}, [string]>(
      'SELECT svg_url FROM map_bases WHERE id = ?'
    )
    .get(id)
  if (!base) return renderNotFound()

  const draft = parseBaseDraft(await req.json().catch(() => null))
  if (!draft) return rejected(['Neteisingi duomenys.'])

  const problems = baseProblems(draft)
  if (problems.length) return rejected(problems)
  if (!isSameSource(id, draft, base.svg_url)) {
    return rejected(['SVG nuorodos ir regionų kodų keisti negalima.'])
  }

  updateBase(id, draft)
  return new Response(null, {status: 204})
}
