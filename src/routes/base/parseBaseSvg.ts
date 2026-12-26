export type SvgPath = {id: string; name: string}
export type Region = {code: string; name: string}
export type ViewBox = {x: number; y: number; width: number; height: number}
export type ParsedSvg = {paths: SvgPath[]; viewBox: ViewBox | null}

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

function toViewBox([x, y, width, height]: number[]): ViewBox | null {
  const isFinite = [x, y, width, height].every(Number.isFinite)
  return isFinite && width! > 0 && height! > 0
    ? {x: x!, y: y!, width: width!, height: height!}
    : null
}

function pixels(length: string | null): number {
  return Number(length?.trim().replace(/px$/, '') || NaN)
}

function parseViewBox(svg: Element): ViewBox | null {
  const viewBox = svg.getAttribute('viewBox')
  if (viewBox !== null) {
    const values = viewBox.trim().split(/[\s,]+/)
    return values.length === 4 ? toViewBox(values.map(Number)) : null
  }
  return toViewBox([
    0,
    0,
    pixels(svg.getAttribute('width')),
    pixels(svg.getAttribute('height')),
  ])
}

export function parseSvg(text: string): ParsedSvg | null {
  const document = new DOMParser().parseFromString(text, 'image/svg+xml')
  if (
    document.documentElement?.localName !== 'svg' ||
    document.documentElement.namespaceURI !== 'http://www.w3.org/2000/svg' ||
    document.querySelector('parsererror')
  ) {
    return null
  }
  return {
    paths: Array.from(document.querySelectorAll('path'), (path) => ({
      id: path.getAttribute('id') ?? '',
      name: path.getAttribute('data-name') ?? '',
    })),
    viewBox: parseViewBox(document.documentElement),
  }
}

export function findRegions(paths: SvgPath[], regex: RegExp): Region[] {
  const names = new Map<string, string>()
  for (const {id, name} of paths) {
    const code = id.match(regex)?.[1]
    if (code) names.set(code, names.get(code) || name.trim())
  }
  return Array.from(names, ([code, name]) => ({code, name: name || code}))
}
