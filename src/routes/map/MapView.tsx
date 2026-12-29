import {useMemo, useRef, useState} from 'react'
import {useLoadSvg} from 'src/routes/base/useLoadSvg.ts'
import {zoomedSize} from 'src/routes/base/zoomedSize.ts'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import type {MapViewRecord} from './getMapViewParams.ts'
import {MapCanvas} from './MapCanvas.tsx'
import {mapOutlines} from './mapOutlines.ts'
import {MapSources} from './MapSources.tsx'
import {renderMarkup} from './markup.tsx'
import {paintedRegions} from './paintedRegions.ts'
import {Photo, viewBoxAttribute} from './svgHelpers.tsx'

const PHOTO_LABEL = 'Originali žemėlapio nuotrauka'

type Layer = 'generated' | 'photo'

const LAYERS: {layer: Layer; label: string}[] = [
  {layer: 'generated', label: 'Sugeneruotas'},
  {layer: 'photo', label: 'Originali nuotrauka'},
]

export default function MapView(record: MapViewRecord) {
  return (
    <main className="container">
      <MapViewer {...record} />
    </main>
  )
}

export function MapViewer({
  map,
  base,
  isEmbedded,
}: MapViewRecord & {isEmbedded?: boolean}) {
  const loaded = useLoadSvg(base.svgUrl)
  const {viewportRef, ...zoomControls} = useZoom()
  const {zoom} = zoomControls
  const [shown, setShown] = useState<Layer[]>(['generated'])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const svg = loaded?.svg
  const viewBox = svg?.viewBox
  const outlines = useMemo(
    () => (svg ? mapOutlines(svg, base.regions) : []),
    [svg, base.regions]
  )
  const painted = useMemo(() => paintedRegions(map.legends), [map.legends])

  const [filters, setFilters] = useState<string[]>([])
  const hasAll = (regionId: string, values: string[]) =>
    values.every((value) => painted[regionId]?.includes(value))
  const shownOutlines = outlines.filter(({id}) => hasAll(id, filters))
  const countRegions = (values: string[]) =>
    base.regions.filter(({id}) => hasAll(id, values)).length
  const toggleFilter = (value: string) => {
    const next = filters.includes(value)
      ? filters.filter((other) => other !== value)
      : [...filters, value]
    setFilters(next)
    if (selectedId && !hasAll(selectedId, next)) setSelectedId(null)
  }

  const selected = base.regions.find(({id}) => id === selectedId)
  const selectedValues = map.legends.filter(({regions}) =>
    regions.includes(selected?.id ?? '')
  )

  const toggle = (layer: Layer) =>
    setShown((current) => {
      if (!current.includes(layer)) return [...current, layer]
      return current.length > 1
        ? current.filter((other) => other !== layer)
        : current
    })

  const toggleSelected = (regionId: string) =>
    setSelectedId((current) => (current === regionId ? null : regionId))

  const canvas = () => {
    if (!loaded) return <p className="map-viewer__status">Įkeliama…</p>
    const isPhotoOnly = !shown.includes('generated')
    if (!viewBox) {
      if (isPhotoOnly) {
        return (
          <img
            className="map-viewer__photo"
            src={map.photoUrl}
            alt={PHOTO_LABEL}
            style={zoomedSize(zoom)}
          />
        )
      }
      return (
        <p className="error-message" role="alert">
          Nepavyko įkelti SVG.
        </p>
      )
    }
    if (isPhotoOnly) {
      return (
        <svg
          className="map-canvas__svg"
          role="img"
          aria-label={PHOTO_LABEL}
          viewBox={viewBoxAttribute(viewBox)}
          width={viewBox.width}
          height={viewBox.height}
          style={zoomedSize(zoom)}
        >
          <Photo url={map.photoUrl} viewBox={viewBox} opacity={1} />
        </svg>
      )
    }
    return (
      <MapCanvas
        ref={svgRef}
        svgUrl={base.svgUrl}
        photoUrl={shown.includes('photo') ? map.photoUrl : ''}
        viewBox={viewBox}
        transform={map.transform}
        outlines={shownOutlines}
        painted={painted}
        title={map.name}
        legends={map.legends}
        legendArea={null}
        isLegendHidden
        selectedRegion={selected?.id}
        onRegionClick={toggleSelected}
        style={zoomedSize(zoom)}
      />
    )
  }

  return (
    <div className="map-viewer">
      {isEmbedded ? null : (
        <header>
          {map.mapCode || map.tags.length ? (
            <p className="map-viewer__breadcrumb">
              {map.mapCode ? (
                <span className="map-viewer__code">{map.mapCode}</span>
              ) : null}
              {map.tags.length ? (
                <span className="map-viewer__tags">{map.tags.join(' · ')}</span>
              ) : null}
            </p>
          ) : null}
          <h1 className="heading map-viewer__title">
            {renderMarkup(map.name)}
          </h1>
        </header>
      )}
      <div className="map-viewer__card">
        <div className="map-viewer__stage">
          <div className="map-viewer__toolbar">
            <ZoomControls {...zoomControls} />
            <div
              className="map-viewer__modes"
              role="group"
              aria-label="Vaizdas"
            >
              {LAYERS.map(({layer, label}) => (
                <button
                  className="map-viewer__mode"
                  type="button"
                  aria-pressed={shown.includes(layer)}
                  onClick={() => toggle(layer)}
                  key={layer}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="map-viewer__viewport" ref={viewportRef}>
            {canvas()}
          </div>
        </div>
        <aside className="map-viewer__side">
          <section className="map-viewer__panel">
            <h2 className="subheading">
              {isEmbedded ? renderMarkup(map.name) : 'Žemėlapio legenda'}
            </h2>
            <ul className="map-viewer__list">
              {map.legends.map((legend) => {
                const isPicked = filters.includes(legend.id)
                const count = countRegions([...filters, legend.id])
                return (
                  <li key={legend.id}>
                    <button
                      className="map-viewer__legend map-viewer__filter"
                      type="button"
                      aria-pressed={isPicked}
                      disabled={!isPicked && !count}
                      onClick={() => toggleFilter(legend.id)}
                    >
                      <span
                        className="map-viewer__swatch"
                        style={{background: legend.color}}
                      />
                      <span className="map-viewer__legend-label">
                        {renderMarkup(legend.label)}
                      </span>
                      <span
                        className="map-viewer__count"
                        title="Punktų skaičius"
                      >
                        {count}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
          <section className="map-viewer__panel map-viewer__point">
            <div className="map-viewer__point-header">
              <h2 className="map-viewer__caption">Pasirinktas punktas</h2>
              {selected ? (
                <span className="map-viewer__point-code">{selected.code}</span>
              ) : null}
            </div>
            {selected ? (
              <>
                <p className="subheading map-viewer__point-name">
                  {selected.name}
                </p>
                <p className="map-viewer__values-title">Reikšmės:</p>
                <ul className="map-viewer__list">
                  {selectedValues.length ? (
                    selectedValues.map((value) => (
                      <li className="map-viewer__legend" key={value.id}>
                        <span
                          className="map-viewer__swatch"
                          style={{background: value.color}}
                        />
                        <span className="map-viewer__value">
                          {renderMarkup(value.label)}
                        </span>
                      </li>
                    ))
                  ) : (
                    <li className="map-viewer__value">—</li>
                  )}
                </ul>
                <button
                  className="button map-viewer__deselect"
                  type="button"
                  onClick={() => setSelectedId(null)}
                >
                  Atžymėti
                </button>
              </>
            ) : (
              <p className="map-viewer__hint">Spustelk punktą žemėlapyje.</p>
            )}
          </section>
        </aside>
      </div>
      {isEmbedded ? null : <MapSources source={map.source} />}
    </div>
  )
}
