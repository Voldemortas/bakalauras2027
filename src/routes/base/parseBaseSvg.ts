export type SvgPath = {id: string; name: string}
export type Region = {code: string; name: string}

export function isSvgUrl(value: string): boolean {
  const protocol = URL.parse(value)?.protocol
  return ['http:', 'https:', 'data:'].includes(protocol ?? '')
}

export function parseRegex(source: string): RegExp | null {
  const literal = /^\/(.*)\/([a-z]*)$/s.exec(source)
  try {
    return literal
      ? new RegExp(literal[1]!, literal[2]!.replace(/[gy]/g, ''))
      : new RegExp(source)
  } catch {
    return null
  }
}

export function parseSvgPaths(text: string): SvgPath[] | null {
  const document = new DOMParser().parseFromString(text, 'image/svg+xml')
  if (
    document.documentElement?.localName !== 'svg' ||
    document.documentElement.namespaceURI !== 'http://www.w3.org/2000/svg' ||
    document.querySelector('parsererror')
  ) {
    return null
  }
  return Array.from(document.querySelectorAll('path'), (path) => ({
    id: path.getAttribute('id') ?? '',
    name: path.getAttribute('data-name') ?? '',
  }))
}

export function findRegions(paths: SvgPath[], regex: RegExp): Region[] {
  const names = new Map<string, string>()
  for (const {id, name} of paths) {
    const code = id.match(regex)?.[1]
    if (code) names.set(code, names.get(code) || name.trim())
  }
  return Array.from(names, ([code, name]) => ({code, name: name || code}))
}
