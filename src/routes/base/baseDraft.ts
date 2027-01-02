import {
  calibrationProblems,
  type LabeledPoint,
  type Point,
} from './calibration.ts'
import {areaRect, type LegendArea} from './legendArea.ts'
import {isSvgUrl, type RegionInfo} from './parseBaseSvg.ts'
import {splitChars} from './specialChars.ts'

export type BaseDraft = {
  name: string
  svgUrl: string
  isPublished: boolean
  regions: RegionInfo[]
  points: LabeledPoint[]
  legendArea: LegendArea
  specialCharacters: string
}

export type BaseRecord = {id: string; base: BaseDraft; userMapCount: number}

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

function isPoint(value: unknown): value is Point {
  return isObject(value) && Number.isFinite(value.x) && Number.isFinite(value.y)
}

function isLabeledPoint(value: unknown): value is LabeledPoint {
  return isPoint(value) && 'label' in value && typeof value.label === 'string'
}

function isLegendArea(value: unknown): value is LegendArea {
  return (
    value === null ||
    (Array.isArray(value) && value.length === 2 && value.every(isPoint))
  )
}

function isFlat(area: LegendArea) {
  if (!area) return false
  const {width, height} = areaRect(area, {x: 0, y: 0, width: 0, height: 0})
  return !width || !height
}

export function parseBaseDraft(value: unknown): BaseDraft | null {
  if (!isObject(value)) return null
  const {name, svgUrl, isPublished, regions, points} = value
  const {legendArea, specialCharacters} = value
  if (
    typeof name !== 'string' ||
    typeof svgUrl !== 'string' ||
    typeof isPublished !== 'boolean' ||
    !Array.isArray(regions) ||
    !regions.every(isRegion) ||
    !Array.isArray(points) ||
    !points.every(isLabeledPoint) ||
    !isLegendArea(legendArea) ||
    typeof specialCharacters !== 'string'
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
    legendArea: legendArea && legendArea.map(({x, y}) => ({x, y})),
    specialCharacters: splitChars(specialCharacters).join(' '),
  }
}

export function filledBaseSteps({
  name,
  svgUrl,
  regions,
  points,
  legendArea,
}: BaseDraft) {
  return {
    source: name.trim() !== '' && isSvgUrl(svgUrl) && regions.length > 0,
    calibration: calibrationProblems(points).length === 0,
    regions: false,
    legend: legendArea !== null,
    save: false,
  }
}

export function baseProblems({
  name,
  svgUrl,
  regions,
  points,
  legendArea,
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
    ...(isFlat(legendArea) ? ['Legendos sritis per maža.'] : []),
  ]
}
