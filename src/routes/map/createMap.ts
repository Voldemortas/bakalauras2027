import {getDatabase} from 'src/db/connection.ts'
import {createBase58Id, insertWithId} from 'src/db/id.ts'
import {insertLegends} from './insertLegends.ts'
import {insertTags} from './insertTags.ts'
import type {MapPayload} from './mapDraft.ts'

export function createMap(
  map: MapPayload,
  username: string,
  generateId = createBase58Id
): string {
  const db = getDatabase()
  const insertMap = db.query(
    `INSERT INTO user_maps (id, name, map_base, map_photo_url, transform, alignment_points,
      legend_area, created_by, edited_at, is_published, show_no_data, map_code, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
          Number(map.isPublished),
          Number(map.showNoData),
          map.mapCode || null,
          map.source
        ),
      generateId
    )
    insertLegends(mapId, map.legends, generateId)
    insertTags(mapId, map.tags)
    return mapId
  })()
}
