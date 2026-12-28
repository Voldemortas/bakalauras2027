import {getDatabase} from 'src/db/connection.ts'
import {createBase58Id, insertWithId} from 'src/db/id.ts'
import type {BaseDraft} from './baseDraft.ts'

export function createBase(
  {
    name,
    svgUrl,
    isPublished,
    regions,
    points,
    legendArea,
    specialCharacters,
  }: BaseDraft,
  generateId = createBase58Id
): string {
  const db = getDatabase()
  const insertBase = db.query(
    `INSERT INTO map_bases (id, name, svg_url, calibration_points, is_published,
      legend_area, special_characters) VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
  const insertRegion = db.query(
    'INSERT INTO regions (id, name, code, map_base) VALUES (?, ?, ?, ?)'
  )

  return db.transaction(() => {
    const baseId = insertWithId(
      (id) =>
        insertBase.run(
          id,
          name,
          svgUrl,
          JSON.stringify(points),
          Number(isPublished),
          legendArea && JSON.stringify(legendArea),
          specialCharacters
        ),
      generateId
    )
    for (const region of regions) {
      insertWithId(
        (id) => insertRegion.run(id, region.name, region.code, baseId),
        generateId
      )
    }
    return baseId
  })()
}
