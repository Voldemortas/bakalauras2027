import type {MouseEvent, ReactNode} from 'react'
import type {Point} from './calibration.ts'
import type {ViewBox} from './parseBaseSvg.ts'

const MARKER_SCALE = 0.007

export function markerRadius(viewBox: ViewBox, zoom: number) {
  return (Math.max(viewBox.width, viewBox.height) * MARKER_SCALE) / zoom
}

export function CalibrationMarker({
  point: {x, y, label},
  number,
  radius,
  onClick,
  children,
}: {
  point: Point & {label: string}
  number: number
  radius: number
  onClick?: (event: MouseEvent) => void
  children?: ReactNode
}) {
  return (
    <g className="base-calibration__marker" onClick={onClick}>
      <title>{label}</title>
      <circle cx={x} cy={y} r={radius} strokeWidth={radius / 5} />
      <text
        className="base-calibration__number"
        x={x}
        y={y}
        fontSize={radius * 1.4}
      >
        {number}
      </text>
      {children}
    </g>
  )
}
