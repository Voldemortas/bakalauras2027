import type {ViewBox} from 'src/routes/base/parseBaseSvg.ts'
import type {MapTransform} from './mapDraft.ts'
import type {MapRegionOutline} from './mapOutlines.ts'
import type {LegendValue, PaintedRegions} from './useMapDraft.tsx'

const STRIPES_PER_WIDTH = 200

export function viewBoxAttribute({x, y, width, height}: ViewBox): string {
  return `${x} ${y} ${width} ${height}`
}

export function transformAttribute({
  xOffset,
  yOffset,
  scaleX,
  scaleY,
  rotation,
}: MapTransform): string {
  return `translate(${xOffset} ${yOffset}) rotate(${rotation}) scale(${scaleX} ${scaleY})`
}

export function BaseImage({
  url,
  viewBox,
  transform,
}: {
  url: string
  viewBox: ViewBox
  transform: MapTransform
}) {
  return (
    <g transform={transformAttribute(transform)}>
      <image href={url} {...viewBox} />
    </g>
  )
}

export function Photo({
  url,
  viewBox,
  opacity,
}: {
  url: string
  viewBox: ViewBox
  opacity: number
}) {
  if (!url) return null
  return (
    <image
      href={url}
      {...viewBox}
      opacity={opacity}
      preserveAspectRatio="none"
    />
  )
}

export function RegionGlow({
  regions,
  transform,
}: {
  regions: MapRegionOutline[]
  transform: MapTransform
}) {
  return (
    <g
      className="region-glow"
      transform={transformAttribute(transform)}
      fill="none"
      pointerEvents="none"
    >
      {regions.map((region, index) => (
        <path
          key={index}
          d={region.d}
          transform={region.transform || undefined}
          fillRule={region.fillRule}
        />
      ))}
    </g>
  )
}

export function colorsOf(legends: LegendValue[]) {
  return new Map(legends.map(({id, color}) => [id, color]))
}

export function fillOf(values: string[], colors: Map<string, string>) {
  if (!values.length) return 'transparent'
  if (values.length === 1) return colors.get(values[0]!)
  return `url(#stripe-${values.join('-')})`
}

export function Stripes({
  painted,
  colors,
  viewBox,
}: {
  painted: PaintedRegions
  colors: Map<string, string>
  viewBox: ViewBox
}) {
  const size = viewBox.width / STRIPES_PER_WIDTH
  const combos = new Map(
    Object.values(painted)
      .filter((values) => values.length > 1)
      .map((values) => [values.join('-'), values])
  )

  return (
    <defs>
      {Array.from(combos, ([id, values]) => (
        <pattern
          key={id}
          id={`stripe-${id}`}
          patternUnits="userSpaceOnUse"
          width={size}
          height={size}
          patternTransform="rotate(45)"
        >
          {values.map((value, index) => (
            <rect
              key={value}
              x={0}
              y={(index * size) / values.length}
              width={size}
              height={size / values.length}
              fill={colors.get(value)}
            />
          ))}
        </pattern>
      ))}
    </defs>
  )
}
