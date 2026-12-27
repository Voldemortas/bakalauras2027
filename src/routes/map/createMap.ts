import {getDatabase} from 'src/db/connection.ts'
import {createBase58Id, insertWithId} from 'src/db/id.ts'
import type {MapPayload} from './mapDraft.ts'

export function createMap(
  map: MapPayload,
  username: string,
  generateId = createBase58Id
): string {
  const db = getDatabase()
  const insertMap = db.query(
    `INSERT INTO user_maps (id, name, map_base, map_photo_url, transform, alignment_points,
      legend_area, created_by, edited_at, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
  const insertLegend = db.query(
    'INSERT INTO legends (id, label, color, map, position) VALUES (?, ?, ?, ?, ?)'
  )
  const insertRegionLegend = db.query(
    'INSERT INTO region_legends (legend, region) VALUES (?, ?)'
  )

  return db.transaction(() => {
    const mapId = insertWithId(
      (id) =>
        insertMap.run(
          id,
          map.name,
          map.baseId,
          map.photoUrl,
          JSON.stringify(map.transform),
          JSON.stringify(map.alignmentPoints),
          map.legendArea && JSON.stringify(map.legendArea),
          username,
          Date.now(),
          Number(map.isPublished)
        ),
      generateId
    )
    map.legends.forEach(({label, color, regions}, position) => {
      const legendId = insertWithId(
        (id) => insertLegend.run(id, label, color, mapId, position),
        generateId
      )
      for (const region of regions) insertRegionLegend.run(legendId, region)
    })
    return mapId
  })()
}
