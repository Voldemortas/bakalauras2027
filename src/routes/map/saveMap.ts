import {getDatabase} from 'src/db/connection.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import {createMap} from './createMap.ts'
import {foreignRegionProblem, rejected} from './mapChecks.ts'
import {mapProblems, parseMapPayload, type MapPayload} from './mapDraft.ts'

function baseProblem(map: MapPayload): string | null {
  const base = getDatabase()
    .query('SELECT 1 FROM map_bases WHERE id = ? AND is_published = 1')
    .get(map.baseId)
  return base ? foreignRegionProblem(map) : 'Pagrindas nerastas.'
}

export async function handleMapPost(req: Request): Promise<Response> {
  const session = getSessionFromRequest(req)
  if (!session) return renderNotFound()

  const map = parseMapPayload(await req.json().catch(() => null))
  if (!map) return rejected(['Neteisingi duomenys.'])

  const problems = mapProblems(map)
  if (problems.length) return rejected(problems)

  const mismatch = baseProblem(map)
  if (mismatch) return rejected([mismatch])

  return Response.json({id: createMap(map, session.username)}, {status: 201})
}
