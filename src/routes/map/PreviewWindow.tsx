import {useRef, useState} from 'react'
import type {ViewBox} from 'src/routes/base/parseBaseSvg.ts'
import {
  colorsOf,
  fillOf,
  BaseImage,
  Photo,
  Stripes,
  transformAttribute,
  viewBoxAttribute,
} from './svgHelpers.tsx'
import {useMapDraft, type LegendValue} from './useMapDraft.tsx'

const LEGEND_TOP = 0.59
const LEGEND_WIDTH = 0.28

function MapLegend({
  title,
  legends,
  viewBox,
}: {
  title: string
  legends: LegendValue[]
  viewBox: ViewBox
}) {
  if (!legends.length) return null
  const x = viewBox.x
  const y = viewBox.y + viewBox.height * LEGEND_TOP
  const width = viewBox.width * LEGEND_WIDTH
  const height = viewBox.y + viewBox.height - y
  const padding = width * 0.03
  const titleSize = width * 0.05
  const rowHeight = (height - padding * 3 - titleSize) / legends.length
  const swatch = Math.min(rowHeight * 0.7, width * 0.12)

  return (
    <g aria-label="Sugeneruota legenda" fontFamily="Tahoma, sans-serif">
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="white"
        fillOpacity={0.9}
        stroke="#333"
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={x + padding}
        y={y + padding + titleSize}
        fontSize={titleSize}
        fill="#111"
      >
        {title || 'Legenda'}
      </text>
      {legends.map((value, index) => {
        const rowY = y + padding * 2 + titleSize + index * rowHeight
        return (
          <g key={value.id}>
            <rect
              x={x + padding}
              y={rowY}
              width={swatch}
              height={swatch}
              fill={value.color}
              stroke="#333"
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={x + padding * 1.5 + swatch}
              y={rowY + swatch * 0.8}
              fontSize={swatch * 0.8}
              fill="#111"
            >
              {value.label || '—'}
            </text>
          </g>
        )
      })}
    </g>
  )
}

export function PreviewWindow() {
  const {draft, base, viewBox, outlines} = useMapDraft()
  const [showPhoto, setShowPhoto] = useState(true)
  const svgRef = useRef<SVGSVGElement>(null)
  const {name, legends, painted, photoUrl, transform} = draft
  const colors = colorsOf(legends)

  if (!base || !viewBox) return null

  const exportSvg = () => {
    const svg = new XMLSerializer().serializeToString(svgRef.current!)
    const url = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}))
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className="map-panel" aria-label="Peržiūra">
      <h2 className="heading">Peržiūra</h2>
      <div className="map-card map-preview__bar">
        <p className="map-text map-preview__item">
          <strong className="map-preview__term">Pavadinimas:</strong>{' '}
          {name || '—'}
        </p>
        <p className="map-text map-preview__item">
          <strong className="map-preview__term">Nudažyta regionų:</strong>{' '}
          {Object.keys(painted).length} /{' '}
          {new Set(outlines.map((outline) => outline.id)).size}
        </p>
        <label className="map-label map-preview__toggle">
          <input
            className="map-checkbox"
            type="checkbox"
            checked={showPhoto}
            onChange={(e) => setShowPhoto(e.target.checked)}
          />
          Rodyti įkeltą paveikslą
        </label>
        <button
          className="button button--primary"
          type="button"
          onClick={exportSvg}
        >
          Eksportuoti SVG
        </button>
      </div>

      <div className="map-card">
        <svg
          ref={svgRef}
          className="map-canvas__svg"
          xmlns="http://www.w3.org/2000/svg"
          viewBox={viewBoxAttribute(viewBox)}
          width={viewBox.width}
          height={viewBox.height}
        >
          <BaseImage
            url={base.svgUrl}
            viewBox={viewBox}
            transform={transform}
          />
          {showPhoto ? (
            <Photo url={photoUrl} viewBox={viewBox} opacity={0.35} />
          ) : null}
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
          <MapLegend title={name} legends={legends} viewBox={viewBox} />
        </svg>
      </div>
    </section>
  )
}
