const tagKey = (tag: string) => tag.toLowerCase()

export function uniqueTags(tags: string[]): string[] {
  const byKey = new Map<string, string>()
  for (const tag of tags) {
    if (!byKey.has(tagKey(tag))) byKey.set(tagKey(tag), tag)
  }
  return [...byKey.values()]
}

export const hasTag = (tags: string[], wanted: string) =>
  tags.some((tag) => tagKey(tag) === tagKey(wanted))

export function withoutTags(tags: string[], excluded: string[]): string[] {
  const keys = new Set(excluded.map(tagKey))
  return tags.filter((tag) => !keys.has(tagKey(tag)))
}
