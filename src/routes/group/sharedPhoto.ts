import type {GroupMap} from './getGroupParams.ts'

export function sharedPhoto(maps: GroupMap[]) {
  const [first] = maps
  if (!first?.photoUrl) return null
  return maps.every(({photoUrl}) => photoUrl === first.photoUrl) ? first : null
}
