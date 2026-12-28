import {getDatabase} from 'src/db/connection.ts'
import {uniqueTags} from './tags.ts'

export function selectTagHints(): string[] {
  const tags = getDatabase()
    .query<{tag: string}, []>('SELECT DISTINCT tag FROM map_tags')
    .all()
    .map(({tag}) => tag)
  return uniqueTags(tags).sort((a, b) => a.localeCompare(b, 'lt'))
}
