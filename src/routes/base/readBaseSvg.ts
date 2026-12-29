import {
  fillRuleIn,
  parseViewBox,
  SVG_NAMESPACE,
  UNDRAWN_TAGS,
  type FillRule,
  type ParsedSvg,
  type SvgPath,
} from './parseBaseSvg.ts'

const NOT_DRAWN_IN_PLACE = new Set(UNDRAWN_TAGS)

type Inherited = {
  transforms: string[]
  fillRule?: FillRule
  isHidden: boolean
}

const localName = ({name}: Bun.XML.Node) => name.slice(name.indexOf(':') + 1)

const attributeOf =
  ({attributes}: Bun.XML.Node) =>
  (name: string) =>
    Object.hasOwn(attributes, name) ? attributes[name]! : null

function parse(text: string): Bun.XML.Node | null {
  try {
    return Bun.XML.parse(text, {compact: false})
  } catch {
    return null
  }
}

function pathsIn(
  node: Bun.XML.Node,
  inherited: Inherited,
  isRoot = false
): SvgPath[] {
  const tag = localName(node)
  const attribute = attributeOf(node)
  const isSvg = tag === 'svg'
  const transforms = isSvg
    ? []
    : [...inherited.transforms, attribute('transform') ?? '']
  const fillRule = fillRuleIn(attribute) ?? inherited.fillRule
  const isHidden =
    inherited.isHidden || NOT_DRAWN_IN_PLACE.has(tag) || (isSvg && !isRoot)
  const own =
    tag === 'path'
      ? [
          {
            id: attribute('id') ?? '',
            name: attribute('data-name') ?? '',
            d: isHidden ? '' : (attribute('d') ?? ''),
            transform: transforms.filter(Boolean).join(' '),
            fillRule,
          },
        ]
      : []

  return [
    ...own,
    ...node.children.flatMap((child) =>
      typeof child === 'object' && 'name' in child
        ? pathsIn(child, {transforms, fillRule, isHidden})
        : []
    ),
  ]
}

export function readBaseSvg(text: string): ParsedSvg | null {
  const root = parse(text)
  if (!root || localName(root) !== 'svg') return null
  const prefix = root.name.slice(0, -'svg'.length - 1)
  const namespace = attributeOf(root)(prefix ? `xmlns:${prefix}` : 'xmlns')
  if (namespace !== SVG_NAMESPACE) return null

  return {
    paths: pathsIn(root, {transforms: [], isHidden: false}, true),
    viewBox: parseViewBox(attributeOf(root)),
  }
}
