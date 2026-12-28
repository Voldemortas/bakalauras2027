import {getDatabase} from 'src/db/connection.ts'
import {insertWithId} from 'src/db/id.ts'
import type {MapLegend} from './mapDraft.ts'

export function insertLegends(
  mapId: string,
  legends: MapLegend[],
  generateId: () => string
) {
  const db = getDatabase()
  const insertLegend = db.query(
    'INSERT INTO legends (id, label, color, map, position) VALUES (?, ?, ?, ?, ?)'
  )
  const insertRegionLegend = db.query(
    'INSERT INTO region_legends (legend, region) VALUES (?, ?)'
  )

  legends.forEach(({label, color, regions}, position) => {
    const legendId = insertWithId(
      (id) => insertLegend.run(id, label, color, mapId, position),
      generateId
    )
    for (const region of regions) insertRegionLegend.run(legendId, region)
  })
}
