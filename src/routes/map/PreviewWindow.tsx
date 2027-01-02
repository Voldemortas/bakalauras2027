import {useRef, useState} from 'react'
import {zoomedFill} from 'src/routes/base/zoomedSize.ts'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {exportSvg} from './exportSvg.ts'
import {MapCanvas} from './MapCanvas.tsx'
import {withNoData} from './noData.ts'
import {useMapDraft} from './useMapDraft.tsx'

export function PreviewWindow() {
  const {draft, base, viewBox, outlines} = useMapDraft()
  const [showPhoto, setShowPhoto] = useState(true)
  const svgRef = useRef<SVGSVGElement>(null)
  const {viewportRef, ...zoomControls} = useZoom()
  const {name, legends, painted, photoUrl, transform} = draft

  if (!base || !viewBox) return null

  const shown = withNoData({
    isShown: draft.showNoData,
    painted,
    legends,
    regions: base.regions,
  })

  return (
    <section className="map-panel map-preview" aria-label="Peržiūra">
      <div className="map-card">
        <ZoomControls {...zoomControls} />
        <div className="map-preview__viewport zoom__viewport" ref={viewportRef}>
          <MapCanvas
            ref={svgRef}
            svgUrl={base.svgUrl}
            photoUrl={showPhoto ? photoUrl : ''}
            viewBox={viewBox}
            transform={transform}
            outlines={outlines}
            painted={shown.painted}
            title={name}
            legends={shown.legends}
            legendArea={base.legendArea}
            style={zoomedFill(zoomControls.zoom)}
          />
        </div>
      </div>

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
    </section>
  )
}
