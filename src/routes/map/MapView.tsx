import {useMemo, useRef, useState} from 'react'
import {zoomedFill} from 'src/routes/base/zoomedSize.ts'
import {regionPath} from 'src/routes/common/regionPath.ts'
import {ViewerHeader} from 'src/routes/common/ViewerHeader.tsx'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import type {MapPageRecord, MapViewRecord} from './getMapViewParams.ts'
import {LegendFilter} from './LegendFilter.tsx'
import {MapCanvas} from './MapCanvas.tsx'
import {MapActions, MapFacts} from './MapPageInfo.tsx'
import {MapSources} from './MapSources.tsx'
import {plainText, renderMarkup} from './markup.tsx'
import {NO_DATA, withNoData} from './noData.ts'
import {paintedRegions, pickedPainted} from './paintedRegions.ts'
import {SelectedPoint} from './SelectedPoint.tsx'
import {Photo, viewBoxAttribute} from './svgHelpers.tsx'
import {SvgStatus} from './SvgStatus.tsx'
import {useRegionViewer, type Selection} from './useRegionViewer.ts'

const PHOTO_LABEL = 'Originali žemėlapio nuotrauka'

type Layer = 'generated' | 'photo'

const LAYERS: {layer: Layer; label: string}[] = [
  {layer: 'generated', label: 'Sugeneruotas'},
  {layer: 'photo', label: 'Originali nuotrauka'},
]

export function MapViewer({
  id,
  map,
  base,
  isEmbedded,
  details,
  selection,
}: MapViewRecord & {
  selection?: Selection
  isEmbedded?: boolean
  details?: MapPageRecord['details']
}) {
  const [shown, setShown] = useState<Layer[]>(['generated'])
  const svgRef = useRef<SVGSVGElement>(null)
  const {painted, legends} = useMemo(
    () =>
      withNoData({
        isShown: map.showNoData,
        painted: paintedRegions(map.legends),
        legends: map.legends,
        regions: base.regions,
      }),
    [map.showNoData, map.legends, base.regions]
  )
  const hasAll = (regionId: string, values: string[]) =>
    values.every((value) => painted[regionId]?.includes(value))
  const {
    isLoaded,
    viewBox,
    viewportRef,
    zoomControls,
    style: limitedStyle,
    filters,
    toggleFilter,
    outlines,
    selected,
    toggleSelected,
    deselect,
  } = useRegionViewer({base, matches: hasAll, selection})
  const style = isEmbedded ? limitedStyle : zoomedFill(zoomControls.zoom)
  const countRegions = (values: string[]) =>
    base.regions.filter(({id}) => hasAll(id, values)).length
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

  const canvas = () => {
    if (!isLoaded) return <SvgStatus isLoaded={false} />
    const isPhotoOnly = !shown.includes('generated')
    if (!viewBox) {
      if (isPhotoOnly) {
        return (
          <img
            className="map-viewer__photo"
            src={map.photoUrl}
            alt={PHOTO_LABEL}
            style={style}
          />
        )
      }
      return <SvgStatus isLoaded />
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
          style={style}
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
        outlines={outlines}
        painted={pickedPainted(painted, filters)}
        title={map.name}
        legends={legends}
        legendArea={null}
        isLegendHidden
        selectedRegion={selected?.id}
        onRegionClick={toggleSelected}
        style={style}
      />
    )
  }

  return (
    <div className="map-viewer">
      <div className="map-viewer__main">
        {isEmbedded ? null : (
          <ViewerHeader
            path={`/map/${id}`}
            linkPath={regionPath(`/map/${id}`, selected?.id)}
            embedTitle={plainText(map.name)}
            meta={
              map.mapCode || map.tags.length ? (
                <p className="map-viewer__breadcrumb">
                  {map.mapCode ? (
                    <span className="map-viewer__code viewer-header__chip">
                      {map.mapCode}
                    </span>
                  ) : null}
                  {map.tags.length ? (
                    <span className="map-viewer__tags">
                      {map.tags.join(' · ')}
                    </span>
                  ) : null}
                </p>
              ) : null
            }
          >
            <div className="viewer-header__title-row map-viewer__heading">
              <h1 className="heading map-viewer__title">
                {renderMarkup(map.name)}
              </h1>
              {details?.canEdit ? <MapActions id={id} name={map.name} /> : null}
            </div>
            {details ? <MapFacts {...details} /> : null}
          </ViewerHeader>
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
            <div
              className="map-viewer__viewport zoom__viewport"
              ref={viewportRef}
            >
              {canvas()}
            </div>
          </div>
          <aside className="map-viewer__side">
            <section className="map-viewer__panel">
              <h2 className="subheading">
                {isEmbedded ? renderMarkup(map.name) : 'Žemėlapio legenda'}
              </h2>
              <ul className="map-viewer__list">
                {legends.map((legend) => {
                  const isPicked = filters.includes(legend.id)
                  const count = countRegions([...filters, legend.id])
                  return (
                    <li key={legend.id}>
                      <LegendFilter
                        color={legend.color}
                        label={legend.label}
                        count={count}
                        isPicked={isPicked}
                        isOutlined={legend.id === NO_DATA.id}
                        disabled={!isPicked && !count}
                        onClick={() => toggleFilter(legend.id)}
                      />
                    </li>
                  )
                })}
              </ul>
            </section>
            <SelectedPoint region={selected} onDeselect={deselect}>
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
            </SelectedPoint>
          </aside>
        </div>
      </div>
      {isEmbedded ? null : <MapSources source={map.source} />}
    </div>
  )
}
