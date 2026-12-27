import {getDatabase} from 'src/db/connection.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import {createMap} from './createMap.ts'
import {mapProblems, parseMapPayload, type MapPayload} from './mapDraft.ts'

function rejected(errors: string[]): Response {
  return Response.json({errors}, {status: 400})
}

function baseMismatch({baseId, legends}: MapPayload): string | null {
  const db = getDatabase()
  const base = db
    .query('SELECT 1 FROM map_bases WHERE id = ? AND is_published = 1')
    .get(baseId)
  if (!base) return 'Pagrindas nerastas.'

  const regions = new Set(
    db
      .query<{id: string}, [string]>(
        'SELECT id FROM regions WHERE map_base = ?'
      )
      .all(baseId)
      .map((region) => region.id)
  )
  const isForeign = legends.some((legend) =>
    legend.regions.some((region) => !regions.has(region))
  )
  return isForeign ? 'Yra šiam pagrindui nepriklausančių regionų.' : null
}

export async function handleMapPost(req: Request): Promise<Response> {
  const session = getSessionFromRequest(req)
  if (!session) return renderNotFound()

  const map = parseMapPayload(await req.json().catch(() => null))
  if (!map) return rejected(['Neteisingi duomenys.'])

  const problems = mapProblems(map)
  if (problems.length) return rejected(problems)

  const mismatch = baseMismatch(map)
  if (mismatch) return rejected([mismatch])

  return Response.json({id: createMap(map, session.username)}, {status: 201})
}
