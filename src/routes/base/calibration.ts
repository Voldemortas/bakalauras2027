import type {ViewBox} from './parseBaseSvg.ts'

export type Point = {x: number; y: number}
export type LabeledPoint = Point & {label: string}
export type CalibrationPoint = LabeledPoint & {id: number}
type Rect = {left: number; top: number; width: number; height: number}

export const MIN_CALIBRATION_POINTS = 3

export function viewBoxScale(rect: Rect, viewBox: ViewBox): number {
  return Math.min(rect.width / viewBox.width, rect.height / viewBox.height)
}

export function projectToViewBox(
  client: Point,
  rect: Rect,
  viewBox: ViewBox
): Point | null {
  const scale = viewBoxScale(rect, viewBox)
  if (!(scale > 0)) return null
  const x =
    (client.x - rect.left - (rect.width - viewBox.width * scale) / 2) / scale
  const y =
    (client.y - rect.top - (rect.height - viewBox.height * scale) / 2) / scale
  return {
    x: Number((viewBox.x + x).toFixed(3)),
    y: Number((viewBox.y + y).toFixed(3)),
  }
}

export function toViewBoxPoint(
  client: Point,
  rect: Rect,
  viewBox: ViewBox
): Point | null {
  const point = projectToViewBox(client, rect, viewBox)
  if (!point) return null
  const x = point.x - viewBox.x
  const y = point.y - viewBox.y
  if (x < 0 || y < 0 || x > viewBox.width || y > viewBox.height) return null
  return point
}

export function calibrationProblems(points: {label: string}[]): string[] {
  const missing = MIN_CALIBRATION_POINTS - points.length
  const unnamed = points.filter((point) => !point.label.trim()).length
  return [
    ...(missing > 0 ? [`Reikia dar taškų: ${missing}.`] : []),
    ...(unnamed ? [`Taškų be aprašymo: ${unnamed}.`] : []),
  ]
}
