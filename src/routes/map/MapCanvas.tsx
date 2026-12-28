import type {CSSProperties, Ref} from 'react'
import type {LegendArea} from 'src/routes/base/legendArea.ts'
import type {ViewBox} from 'src/routes/base/parseBaseSvg.ts'
import type {MapTransform} from './mapDraft.ts'
import {MapLegend} from './MapLegend.tsx'
import type {MapRegionOutline} from './mapOutlines.ts'
import {
  colorsOf,
  fillOf,
  BaseImage,
  Photo,
  Stripes,
  transformAttribute,
  viewBoxAttribute,
} from './svgHelpers.tsx'
import type {LegendValue, PaintedRegions} from './useMapDraft.tsx'

type MapCanvasProps = {
  ref: Ref<SVGSVGElement>
  svgUrl: string
  photoUrl: string
  viewBox: ViewBox
  transform: MapTransform
  outlines: MapRegionOutline[]
  painted: PaintedRegions
  title: string
  legends: LegendValue[]
  legendArea: LegendArea
  style?: CSSProperties
}

export function MapCanvas({
  ref,
  svgUrl,
  photoUrl,
  viewBox,
  transform,
  outlines,
  painted,
  title,
  legends,
  legendArea,
  style,
}: MapCanvasProps) {
  const colors = colorsOf(legends)

  return (
    <svg
      ref={ref}
      className="map-canvas__svg"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBoxAttribute(viewBox)}
      width={viewBox.width}
      height={viewBox.height}
      style={style}
    >
      <BaseImage url={svgUrl} viewBox={viewBox} transform={transform} />
      <Photo url={photoUrl} viewBox={viewBox} opacity={0.35} />
      <Stripes painted={painted} colors={colors} viewBox={viewBox} />
      <g transform={transformAttribute(transform)}>
        {outlines.map((region, index) => {
          const values = painted[region.id] ?? []
          return (
            <path
              key={index}
              d={region.d}
              transform={region.transform || undefined}
              fillRule={region.fillRule}
              fill={fillOf(values, colors)}
              fillOpacity={values.length ? 0.55 : 0}
              stroke="#888"
              vectorEffect="non-scaling-stroke"
            >
              <title>{region.name}</title>
            </path>
          )
        })}
      </g>
      <MapLegend
        title={title}
        legends={legends}
        area={legendArea}
        viewBox={viewBox}
      />
    </svg>
  )
}
