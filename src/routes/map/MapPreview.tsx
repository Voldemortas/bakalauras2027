import {useMemo, useRef, useState} from 'react'
import {useLoadSvg} from 'src/routes/base/useLoadSvg.ts'
import {zoomedSize} from 'src/routes/base/zoomedSize.ts'
import {DeleteButton} from 'src/routes/common/DeleteButton.tsx'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {exportSvg} from './exportSvg.ts'
import type {MapPreviewRecord} from './getMapPreviewParams.ts'
import {MapCanvas} from './MapCanvas.tsx'
import {mapOutlines} from './mapOutlines.ts'
import {MapSources} from './MapSources.tsx'
import {paintedRegions} from './paintedRegions.ts'
import {renderMarkup} from './markup.tsx'

function MapView({map, base}: Pick<MapPreviewRecord, 'map' | 'base'>) {
  const loaded = useLoadSvg(base.svgUrl)
  const {viewportRef, ...zoomControls} = useZoom()
  const [showPhoto, setShowPhoto] = useState(true)
  const svgRef = useRef<SVGSVGElement>(null)
  const svg = loaded?.svg
  const outlines = useMemo(
    () => (svg ? mapOutlines(svg, base.regions) : []),
    [svg, base.regions]
  )

  if (!loaded) return <p className="map-view__status">Įkeliama…</p>
  const viewBox = svg?.viewBox
  if (!viewBox) {
    return (
      <p className="error-message" role="alert">
        Nepavyko įkelti SVG.
      </p>
    )
  }

  return (
    <div className="map-card">
      <div className="map-view__bar">
        <ZoomControls {...zoomControls} />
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
      <div className="workspace__canvas" ref={viewportRef}>
        <MapCanvas
          ref={svgRef}
          svgUrl={base.svgUrl}
          photoUrl={showPhoto ? map.photoUrl : ''}
          viewBox={viewBox}
          transform={map.transform}
          outlines={outlines}
          painted={paintedRegions(map.legends)}
          title={map.name}
          legends={map.legends}
          legendArea={base.legendArea}
          style={zoomedSize(zoomControls.zoom)}
        />
      </div>
    </div>
  )
}

export default function MapPreview({
  id,
  map,
  base,
  editedAt,
  author,
  canEdit,
}: MapPreviewRecord) {
  const regionNames = new Map(base.regions.map(({id, name}) => [id, name]))
  const facts = [
    ['Pagrindas', base.name],
    ['Redaguota', new Date(editedAt).toLocaleDateString('lt-LT')],
    ['Autorius', author || '—'],
    ...(canEdit ? [['Paskelbtas', map.isPublished ? 'Taip' : 'Ne']] : []),
  ]

  return (
    <main className="map-view container">
      <div className="map-view__header">
        <h1 className="heading map-view__title">{renderMarkup(map.name)}</h1>
        {canEdit ? (
          <div className="map-view__actions">
            <a className="button" href="/map/list">
              Grįžti į sąrašą
            </a>
            <a className="button" href={`/map/${id}/edit`}>
              Redaguoti
            </a>
            <DeleteButton
              url={`/map/${id}`}
              question={`Ištrinti žemėlapį „${map.name}“?`}
              onDeleted={() => window.location.assign('/map/list')}
            />
          </div>
        ) : null}
      </div>
      <dl className="map-view__summary">
        {facts.map(([term, value]) => (
          <div className="map-view__row" key={term}>
            <dt className="map-view__term">{term}</dt>
            <dd className="map-view__value">{value}</dd>
          </div>
        ))}
      </dl>
      <MapView map={map} base={base} />
      <h2 className="subheading">Legenda</h2>
      <div className="map-view__scroll">
        <table className="map-view__table">
          <thead>
            <tr>
              <th className="map-view__heading" scope="col">
                Reikšmė
              </th>
              <th className="map-view__heading" scope="col">
                Regionai
              </th>
            </tr>
          </thead>
          <tbody>
            {map.legends.map((legend) => (
              <tr key={legend.id}>
                <th className="map-view__legend" scope="row">
                  <span
                    className="map-view__swatch"
                    style={{background: legend.color}}
                  />
                  {renderMarkup(legend.label)}
                </th>
                <td className="map-view__cell">
                  {legend.regions
                    .map((region) => regionNames.get(region))
                    .join(', ') || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <MapSources source={map.source} />
    </main>
  )
}
