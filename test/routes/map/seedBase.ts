import type {Database} from 'bun:sqlite'

export const POINTS = [
  {label: 'A', x: 0, y: 0},
  {label: 'B', x: 100, y: 0},
  {label: 'C', x: 0, y: 100},
]

export function seedBase(
  db: Database,
  id = 'base0001',
  {
    name = 'Lietuva',
    isPublished = true,
    regions = ['reg00001', 'reg00002'],
  } = {}
) {
  db.query(
    'INSERT INTO map_bases (id, name, svg_url, calibration_points, is_published) VALUES (?, ?, ?, ?, ?)'
  ).run(
    id,
    name,
    'https://example.com/a.svg',
    JSON.stringify(POINTS),
    Number(isPublished)
  )
  regions.forEach((regionId, index) =>
    db
      .query(
        'INSERT INTO regions (id, name, code, map_base) VALUES (?, ?, ?, ?)'
      )
      .run(regionId, `Regionas ${index + 1}`, String(index + 1), id)
  )
}
