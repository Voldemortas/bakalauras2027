import {calibrationProblems, type Point} from './calibration.ts'
import {isSvgUrl, type RegionInfo} from './parseBaseSvg.ts'

export type BaseDraft = {
  name: string
  svgUrl: string
  isPublished: boolean
  regions: RegionInfo[]
  points: (Point & {label: string})[]
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isRegion(value: unknown): value is RegionInfo {
  return (
    isObject(value) &&
    typeof value.code === 'string' &&
    typeof value.name === 'string'
  )
}

function isPoint(value: unknown): value is BaseDraft['points'][number] {
  return (
    isObject(value) &&
    typeof value.label === 'string' &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y)
  )
}

export type BaseRecord = {id: string; base: BaseDraft; userMapCount: number}

export function parseBaseDraft(value: unknown): BaseDraft | null {
  if (!isObject(value)) return null
  const {name, svgUrl, isPublished, regions, points} = value
  if (
    typeof name !== 'string' ||
    typeof svgUrl !== 'string' ||
    typeof isPublished !== 'boolean' ||
    !Array.isArray(regions) ||
    !regions.every(isRegion) ||
    !Array.isArray(points) ||
    !points.every(isPoint)
  ) {
    return null
  }
  return {
    name: name.trim(),
    svgUrl: svgUrl.trim(),
    isPublished,
    regions: regions.map(({code, name}) => ({
      code: code.trim(),
      name: name.trim(),
    })),
    points: points.map(({label, x, y}) => ({label: label.trim(), x, y})),
  }
}

export function baseProblems({
  name,
  svgUrl,
  regions,
  points,
}: BaseDraft): string[] {
  const hasBlankRegion = regions.some(
    (region) => !region.code.trim() || !region.name.trim()
  )
  const hasRepeatedCode =
    new Set(regions.map((region) => region.code)).size !== regions.length
  return [
    ...(name.trim() ? [] : ['Įrašyk pavadinimą.']),
    ...(isSvgUrl(svgUrl) ? [] : ['Neteisinga SVG nuoroda.']),
    ...(regions.length ? [] : ['Nerasta nė vieno regiono.']),
    ...(hasBlankRegion ? ['Yra regionų be kodo ar pavadinimo.'] : []),
    ...(hasRepeatedCode ? ['Regionų kodai kartojasi.'] : []),
    ...calibrationProblems(points),
  ]
}
