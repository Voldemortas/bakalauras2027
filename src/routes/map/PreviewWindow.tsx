import {useRef, useState} from 'react'
import {exportSvg} from './exportSvg.ts'
import {MapCanvas} from './MapCanvas.tsx'
import {useMapDraft} from './useMapDraft.tsx'

export function PreviewWindow() {
  const {draft, base, viewBox, outlines} = useMapDraft()
  const [showPhoto, setShowPhoto] = useState(true)
  const svgRef = useRef<SVGSVGElement>(null)
  const {name, legends, painted, photoUrl, transform} = draft

  if (!base || !viewBox) return null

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
          onClick={() => exportSvg(svgRef.current!)}
        >
          Eksportuoti SVG
        </button>
      </div>

      <div className="map-card">
        <MapCanvas
          ref={svgRef}
          svgUrl={base.svgUrl}
          photoUrl={showPhoto ? photoUrl : ''}
          viewBox={viewBox}
          transform={transform}
          outlines={outlines}
          painted={painted}
          title={name}
          legends={legends}
          legendArea={base.legendArea}
        />
      </div>
    </section>
  )
}
