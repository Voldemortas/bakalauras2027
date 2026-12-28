import {getDatabase} from 'src/db/connection.ts'
import {SELECT_BASES, toMapBase, type BaseRow} from './getMapBase.ts'
import type {MapBase} from './mapDraft.ts'
import {selectTagHints} from './selectTagHints.ts'

export function getMapNewParams(): {bases: MapBase[]; tagHints: string[]} {
  const rows = getDatabase()
    .query<BaseRow, []>(`${SELECT_BASES} WHERE is_published = 1`)
    .all()

  return {
    bases: rows
      .sort((a, b) => a.name.localeCompare(b.name, 'lt'))
      .map(toMapBase),
    tagHints: selectTagHints(),
  }
}
