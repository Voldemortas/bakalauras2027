export const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

export const UNDRAWN_TAGS = [
  'defs',
  'clipPath',
  'mask',
  'pattern',
  'symbol',
  'marker',
]

export type FillRule = 'nonzero' | 'evenodd'
type PathGeometry = {d: string; transform: string; fillRule?: FillRule}
export type SvgPath = PathGeometry & {id: string; name: string}
export type RegionOutline = PathGeometry & {code: string}
export type RegionInfo = {code: string; name: string}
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

export function parseViewBox(
  attribute: (name: string) => string | null
): ViewBox | null {
  const viewBox = attribute('viewBox')
  if (viewBox !== null) {
    const values = viewBox.trim().split(/[\s,]+/)
    return values.length === 4 ? toViewBox(values.map(Number)) : null
  }
  return toViewBox([
    0,
    0,
    pixels(attribute('width')),
    pixels(attribute('height')),
  ])
}

const NOT_DRAWN_IN_PLACE = [...UNDRAWN_TAGS, 'svg svg'].join(', ')

function transformsOf(element: Element): string {
  const transforms: string[] = []
  for (
    let node: Element | null = element;
    node && node.localName !== 'svg';
    node = node.parentElement
  ) {
    transforms.unshift(node.getAttribute('transform') ?? '')
  }
  return transforms.filter(Boolean).join(' ')
}

export function fillRuleIn(
  attribute: (name: string) => string | null
): FillRule | undefined {
  const styled = /(?:^|;)\s*fill-rule\s*:\s*([a-z]+)/.exec(
    attribute('style') ?? ''
  )?.[1]
  const rule = styled ?? attribute('fill-rule')
  if (rule === 'nonzero' || rule === 'evenodd') return rule
}

function fillRuleOf(element: Element): FillRule | undefined {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const rule = fillRuleIn((name) => node.getAttribute(name))
    if (rule) return rule
  }
}

export function parseSvg(text: string): ParsedSvg | null {
  const document = new DOMParser().parseFromString(text, 'image/svg+xml')
  if (
    document.documentElement?.localName !== 'svg' ||
    document.documentElement.namespaceURI !== SVG_NAMESPACE ||
    document.querySelector('parsererror')
  ) {
    return null
  }
  return {
    paths: Array.from(document.querySelectorAll('path'), (path) => ({
      id: path.getAttribute('id') ?? '',
      name: path.getAttribute('data-name') ?? '',
      d: path.closest(NOT_DRAWN_IN_PLACE) ? '' : (path.getAttribute('d') ?? ''),
      transform: transformsOf(path),
      fillRule: fillRuleOf(path),
    })),
    viewBox: parseViewBox((name) =>
      document.documentElement.getAttribute(name)
    ),
  }
}

function codePattern(code: string): RegExp {
  const literal = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const longer = /\d$/.test(code) ? '(?!\\d)' : '(?!\\p{L})'
  return new RegExp(`${literal}${longer}`, 'gu')
}

export function findOutlinesByCodes(
  paths: SvgPath[],
  codes: string[]
): RegionOutline[] {
  const patterns = [...codes]
    .sort((a, b) => b.length - a.length)
    .map((code) => ({code, pattern: codePattern(code)}))
  const matches = paths.map((path) =>
    patterns.flatMap(({code, pattern}) =>
      Array.from(path.id.matchAll(pattern), ({index}) => ({
        code,
        prefix: path.id.slice(0, index),
      }))
    )
  )
  const codesByPrefix = new Map<string, Set<string>>()
  for (const {code, prefix} of matches.flat()) {
    const found = codesByPrefix.get(prefix) ?? new Set()
    codesByPrefix.set(prefix, found.add(code))
  }
  const [mostCommon] = [...codesByPrefix].sort(
    ([, a], [, b]) => b.size - a.size
  )
  const [commonPrefix, codesUnderPrefix] = mostCommon ?? []
  return paths.flatMap(({d, transform, fillRule}, index) => {
    const found = matches[index]!
    const match =
      found.find(({prefix}) => prefix === commonPrefix) ??
      found.find(({code}) => !codesUnderPrefix?.has(code))
    return match && d ? [{code: match.code, d, transform, fillRule}] : []
  })
}

function codeOf(id: string, regex: RegExp) {
  return id.match(regex)?.[0]
}

export function findOutlinesByRegex(
  paths: SvgPath[],
  regex: RegExp
): RegionOutline[] {
  return paths.flatMap(({id, d, transform, fillRule}) => {
    const code = codeOf(id, regex)
    return code && d ? [{code, d, transform, fillRule}] : []
  })
}

export function findRegions(paths: SvgPath[], regex: RegExp): RegionInfo[] {
  const names = new Map<string, string>()
  for (const {id, name} of paths) {
    const code = codeOf(id, regex)
    if (code) names.set(code, names.get(code) || name.trim())
  }
  return Array.from(names, ([code, name]) => ({code, name: name || code}))
}
