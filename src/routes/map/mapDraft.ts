import type {Point} from 'src/routes/base/calibration.ts'
import type {LegendArea} from 'src/routes/base/legendArea.ts'
import {isSvgUrl, type RegionInfo} from 'src/routes/base/parseBaseSvg.ts'
import {uniqueTags} from './tags.ts'

export type AlignmentPoint = {label: string; base: Point; overlay: Point}

export type MapTransform = {
  xOffset: number
  yOffset: number
  scaleX: number
  scaleY: number
  rotation: number
}

export type MapLegend = {label: string; color: string; regions: string[]}

export type MapPayload = {
  name: string
  baseId: string
  photoUrl: string
  isPublished: boolean
  showNoData: boolean
  mapCode: string
  source: string
  tags: string[]
  transform: MapTransform
  alignmentPoints: AlignmentPoint[]
  legendArea: Point[] | null
  legends: MapLegend[]
}

export type MapRegion = RegionInfo & {id: string}

export type MapBase = {
  id: string
  name: string
  svgUrl: string
  points: (Point & {label: string})[]
  regions: MapRegion[]
  legendArea: LegendArea
  specialCharacters: string
}

export type MapRecord = {
  id: string
  map: Omit<MapPayload, 'legends'> & {legends: (MapLegend & {id: string})[]}
}

export const DEFAULT_TRANSFORM: MapTransform = {
  xOffset: 0,
  yOffset: 0,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isPoint(value: unknown): value is Point {
  return isObject(value) && Number.isFinite(value.x) && Number.isFinite(value.y)
}

function isAlignmentPoint(value: unknown): value is AlignmentPoint {
  return (
    isObject(value) &&
    typeof value.label === 'string' &&
    isPoint(value.base) &&
    isPoint(value.overlay)
  )
}

function isTransform(value: unknown): value is MapTransform {
  return (
    isObject(value) &&
    Object.keys(DEFAULT_TRANSFORM).every((key) =>
      Number.isFinite(value[key])
    ) &&
    value.scaleX !== 0 &&
    value.scaleY !== 0
  )
}

function isLegendArea(value: unknown): value is Point[] {
  return Array.isArray(value) && value.length === 2 && value.every(isPoint)
}

function isLegend(value: unknown): value is MapLegend {
  return (
    isObject(value) &&
    typeof value.label === 'string' &&
    typeof value.color === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(value.color) &&
    Array.isArray(value.regions) &&
    value.regions.every((region) => typeof region === 'string')
  )
}

export function parseMapPayload(value: unknown): MapPayload | null {
  if (!isObject(value)) return null
  const {name, baseId, photoUrl, isPublished, transform} = value
  const {showNoData, mapCode, source, tags} = value
  const {alignmentPoints, legendArea, legends} = value
  if (
    typeof name !== 'string' ||
    typeof baseId !== 'string' ||
    typeof photoUrl !== 'string' ||
    typeof isPublished !== 'boolean' ||
    typeof showNoData !== 'boolean' ||
    typeof mapCode !== 'string' ||
    typeof source !== 'string' ||
    !Array.isArray(tags) ||
    !tags.every((tag) => typeof tag === 'string') ||
    !isTransform(transform) ||
    !Array.isArray(alignmentPoints) ||
    !alignmentPoints.every(isAlignmentPoint) ||
    !(legendArea === null || isLegendArea(legendArea)) ||
    !Array.isArray(legends) ||
    !legends.every(isLegend)
  ) {
    return null
  }
  return {
    name: name.trim(),
    baseId,
    photoUrl: photoUrl.trim(),
    isPublished,
    showNoData,
    mapCode: mapCode.trim(),
    source: source.trim(),
    tags: uniqueTags(tags.map((tag) => tag.trim()).filter(Boolean)),
    transform,
    alignmentPoints,
    legendArea,
    legends: legends.map(({label, color, regions}) => ({
      label: label.trim(),
      color,
      regions: [...new Set(regions)],
    })),
  }
}

function areLabelled(legends: MapLegend[]) {
  const labels = legends.map((legend) => legend.label.trim()).filter(Boolean)
  return (
    legends.length > 0 &&
    labels.length === legends.length &&
    new Set(labels).size === labels.length
  )
}

export function filledSteps({
  name,
  baseId,
  photoUrl,
  legends,
  mapCode,
  source,
}: MapPayload) {
  return {
    adjust: baseId !== '' && isSvgUrl(photoUrl),
    legend: name.trim() !== '' && areLabelled(legends),
    painting: legends.some(({regions}) => regions.length > 0),
    preview: false,
    save: mapCode.trim() !== '' && source.trim() !== '',
  }
}

export function mapProblems({
  name,
  baseId,
  photoUrl,
  legends,
}: MapPayload): string[] {
  const labels = legends.map((legend) => legend.label.trim())
  const named = labels.filter(Boolean)
  return [
    ...(name.trim() ? [] : ['Įrašyk pavadinimą.']),
    ...(baseId ? [] : ['Pasirink pagrindą.']),
    ...(isSvgUrl(photoUrl) ? [] : ['Neteisinga žemėlapio paveikslo nuoroda.']),
    ...(legends.length ? [] : ['Pridėk bent vieną legendos reikšmę.']),
    ...(named.length < labels.length
      ? ['Yra legendos reikšmių be pavadinimo.']
      : []),
    ...(new Set(named).size < named.length
      ? ['Legendos reikšmės turi būti unikalios.']
      : []),
  ]
}
