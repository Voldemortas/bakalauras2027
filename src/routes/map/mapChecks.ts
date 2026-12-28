import {getDatabase} from 'src/db/connection.ts'
import type {MapPayload} from './mapDraft.ts'

export function rejected(errors: string[]): Response {
  return Response.json({errors}, {status: 400})
}

export function foreignRegionProblem({
  baseId,
  legends,
}: MapPayload): string | null {
  const regions = new Set(
    getDatabase()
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
