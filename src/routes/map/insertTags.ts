import {getDatabase} from 'src/db/connection.ts'

export function insertTags(mapId: string, tags: string[]) {
  const insertTag = getDatabase().query(
    'INSERT INTO map_tags (map, tag) VALUES (?, ?)'
  )
  for (const tag of tags) insertTag.run(mapId, tag)
}
