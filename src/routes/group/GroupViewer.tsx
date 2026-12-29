import {Fragment, useMemo} from 'react'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {LegendFilter} from 'src/routes/map/LegendFilter.tsx'
import {MapCanvas} from 'src/routes/map/MapCanvas.tsx'
import {MapSources} from 'src/routes/map/MapSources.tsx'
import {renderMarkup} from 'src/routes/map/markup.tsx'
import {SelectedPoint} from 'src/routes/map/SelectedPoint.tsx'
import {SvgStatus} from 'src/routes/map/SvgStatus.tsx'
import {useRegionViewer} from 'src/routes/map/useRegionViewer.ts'
import type {GroupRecord} from './getGroupParams.ts'
import {comboLegends, comboPainted, EMPTY_SET} from './groupCombos.ts'
import {UNTRANSFORMED} from './untransformed.ts'

export function GroupViewer({
  base,
  maps,
  combos,
  isEmbedded,
}: GroupRecord & {isEmbedded?: boolean}) {
  const painted = useMemo(() => comboPainted(combos), [combos])
  const legends = useMemo(() => comboLegends(maps, combos), [maps, combos])
  const {
    isLoaded,
    viewBox,
    viewportRef,
    zoomControls,
    style,
    filters,
    toggleFilter,
    outlines,
    selected,
    toggleSelected,
    deselect,
  } = useRegionViewer({
    base,
    matches: (regionId, picked) =>
      !picked.length ||
      picked.some((combo) => painted[regionId]?.includes(combo)),
  })
  const selectedMaps = maps.map((map) => ({
    ...map,
    legends: map.legends.filter(({regions}) =>
      regions.includes(selected?.id ?? '')
    ),
  }))
  const selectedColors = legends.filter(({id}) =>
    painted[selected?.id ?? '']?.includes(id)
  )
  const codes = [...new Set(maps.map(({mapCode}) => mapCode).filter(Boolean))]
  const sources = [...new Set(maps.map(({source}) => source).filter(Boolean))]

  const canvas = () => {
    if (!viewBox) return <SvgStatus isLoaded={isLoaded} />
    return (
      <MapCanvas
        svgUrl={base.svgUrl}
        photoUrl=""
        viewBox={viewBox}
        transform={UNTRANSFORMED}
        outlines={outlines}
        painted={painted}
        title={base.name}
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
      {isEmbedded ? null : (
        <header>
          {codes.length ? (
            <p className="map-viewer__breadcrumb">
              <span className="map-viewer__code">{codes.join(' · ')}</span>
            </p>
          ) : null}
          <h1 className="heading map-viewer__title">
            {maps.map((map, index) => (
              <Fragment key={map.id}>
                {index ? ' + ' : null}
                {renderMarkup(map.name)}
              </Fragment>
            ))}
          </h1>
        </header>
      )}
      <div className="map-viewer__card">
        <div className="map-viewer__stage">
          <div className="map-viewer__toolbar">
            <ZoomControls {...zoomControls} />
          </div>
          <div className="map-viewer__viewport" ref={viewportRef}>
            {canvas()}
          </div>
        </div>
        <aside className="map-viewer__side">
          <section className="map-viewer__panel">
            <h2 className="subheading">Reikšmės</h2>
            <ul className="map-viewer__list">
              {legends.map((legend, index) => (
                <li key={legend.id}>
                  <LegendFilter
                    color={legend.color}
                    label={legend.label}
                    count={combos[index]!.regions.length}
                    isPicked={filters.includes(legend.id)}
                    onClick={() => toggleFilter(legend.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
          <SelectedPoint
            region={selected}
            onDeselect={deselect}
            marker={selectedColors.map(({id, color}) => (
              <span
                className="map-viewer__swatch group-viewer__point-color"
                style={{background: color}}
                key={id}
              />
            ))}
          >
            {selectedMaps.map((map) => (
              <div className="group-viewer__map" key={map.id}>
                <p className="group-viewer__point-map">
                  {renderMarkup(map.name)}
                </p>
                <ul className="map-viewer__list">
                  {map.legends.map((legend) => (
                    <li className="map-viewer__value" key={legend.id}>
                      {renderMarkup(legend.label)}
                    </li>
                  ))}
                  {map.legends.length ? null : (
                    <li className="map-viewer__value">{EMPTY_SET}</li>
                  )}
                </ul>
              </div>
            ))}
          </SelectedPoint>
        </aside>
      </div>
      {isEmbedded ? null : <MapSources source={sources.join('\n')} />}
    </div>
  )
}
