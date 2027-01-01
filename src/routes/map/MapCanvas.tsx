import {Fragment, type CSSProperties, type Ref} from 'react'
import type {LegendArea} from 'src/routes/base/legendArea.ts'
import {SVG_NAMESPACE, type ViewBox} from 'src/routes/base/parseBaseSvg.ts'
import type {MapTransform} from './mapDraft.ts'
import {MapLegend} from './MapLegend.tsx'
import type {MapRegionOutline} from './mapOutlines.ts'
import {selectionBorders} from './selectionBorders.ts'
import {
  colorsOf,
  fillOf,
  generatedOpacity,
  BaseImage,
  Photo,
  RegionGlow,
  Stripes,
  transformAttribute,
  viewBoxAttribute,
} from './svgHelpers.tsx'
import type {LegendValue, PaintedRegions} from './useMapDraft.tsx'

const PHOTO_OPACITY = 0.35
const PHOTO_PREVAILS_FROM = 50
const REGION_OPACITY_OVER_PHOTO = 0.55
const REGION_BORDER_COLOR = '#888'
const SELECTED_OUTLINE_COLOR = '#191c19'
const SELECTED_OUTLINE_WIDTH = 2
const SELECTED_OUTLINE_OPACITY = 0.6

type MapCanvasProps = {
  ref?: Ref<SVGSVGElement>
  svgUrl: string
  photoUrl: string
  photoValue?: number
  viewBox: ViewBox
  transform: MapTransform
  outlines: MapRegionOutline[]
  painted: PaintedRegions
  title: string
  legends: LegendValue[]
  legendKeys?: LegendValue[]
  legendArea: LegendArea
  style?: CSSProperties
  isLegendHidden?: boolean
  selectedRegion?: string
  onRegionClick?: (regionId: string) => void
}

export function MapCanvas({
  ref,
  svgUrl,
  photoUrl,
  photoValue,
  viewBox,
  transform,
  outlines,
  painted,
  title,
  legends,
  legendKeys = legends,
  legendArea,
  style,
  isLegendHidden,
  selectedRegion,
  onRegionClick,
}: MapCanvasProps) {
  const colors = colorsOf(legends)
  const selected = outlines.filter(({id}) => id === selectedRegion)
  const borders = selectionBorders(
    outlines,
    selected.map(({id}) => id)
  )
  const isFaded = photoValue !== undefined
  const regionOpacity = photoUrl && !isFaded ? REGION_OPACITY_OVER_PHOTO : 1
  const Generated = isFaded ? 'g' : Fragment
  const generatedProps = isFaded
    ? {
        className: 'map-canvas__generated',
        opacity: generatedOpacity(photoValue),
      }
    : {}

  return (
    <svg
      ref={ref}
      className={
        isFaded && photoValue >= PHOTO_PREVAILS_FROM
          ? 'map-canvas__svg map-canvas__svg--photo'
          : 'map-canvas__svg'
      }
      xmlns={SVG_NAMESPACE}
      viewBox={viewBoxAttribute(viewBox)}
      width={viewBox.width}
      height={viewBox.height}
      style={style}
    >
      <Photo
        url={photoValue === 0 ? '' : photoUrl}
        viewBox={viewBox}
        opacity={isFaded ? photoValue / 100 : PHOTO_OPACITY}
      />
      <Generated {...generatedProps}>
        <Stripes painted={painted} colors={colors} viewBox={viewBox} />
        <g transform={transformAttribute(transform)}>
          {outlines.map((region, index) => {
            const values = painted[region.id] ?? []
            return (
              <path
                key={index}
                className={
                  onRegionClick
                    ? 'map-paint__region map-paint__region--clickable'
                    : undefined
                }
                aria-current={region.id === selectedRegion || undefined}
                onClick={onRegionClick && (() => onRegionClick(region.id))}
                d={region.d}
                transform={region.transform || undefined}
                fillRule={region.fillRule}
                fill={fillOf(values, colors)}
                fillOpacity={values.length ? regionOpacity : 0}
                stroke={REGION_BORDER_COLOR}
                vectorEffect="non-scaling-stroke"
              >
                <title>{region.name}</title>
              </path>
            )
          })}
        </g>
        <g pointerEvents="none" opacity={1}>
          <BaseImage url={svgUrl} viewBox={viewBox} transform={transform} />
        </g>
      </Generated>
      <RegionGlow regions={selected} transform={transform} />
      <g transform={transformAttribute(transform)}>
        {borders.map((region, index) => (
          <path
            key={`outline-${index}`}
            className="map-canvas__outline"
            d={region.d}
            transform={region.transform || undefined}
            fill="none"
            stroke={SELECTED_OUTLINE_COLOR}
            strokeWidth={SELECTED_OUTLINE_WIDTH}
            strokeOpacity={SELECTED_OUTLINE_OPACITY}
            vectorEffect="non-scaling-stroke"
            pointerEvents="none"
          />
        ))}
      </g>
      {isLegendHidden ? null : (
        <MapLegend
          title={title}
          legends={legendKeys}
          area={legendArea}
          viewBox={viewBox}
        />
      )}
    </svg>
  )
}
