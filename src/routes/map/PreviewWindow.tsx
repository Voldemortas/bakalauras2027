import {useRef, useState} from 'react'
import {
  colorsOf,
  fillOf,
  BaseImage,
  Photo,
  Stripes,
  transformAttribute,
  viewBoxAttribute,
} from './svgHelpers.tsx'
import {MapLegend} from './MapLegend.tsx'
import {useMapDraft} from './useMapDraft.tsx'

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
          <MapLegend
            title={name}
            legends={legends}
            area={base.legendArea}
            viewBox={viewBox}
          />
        </svg>
      </div>
    </section>
  )
}
