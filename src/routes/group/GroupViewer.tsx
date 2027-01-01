import {useMemo} from 'react'
import {regionPath} from 'src/routes/common/regionPath.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {LegendFilter} from 'src/routes/map/LegendFilter.tsx'
import {MapCanvas} from 'src/routes/map/MapCanvas.tsx'
import {MapSources} from 'src/routes/map/MapSources.tsx'
import {
  PhotoSlider,
  usePhotoValue,
  type PhotoValue,
} from 'src/routes/map/PhotoSlider.tsx'
import {NO_DATA} from 'src/routes/map/noData.ts'
import {pickedPainted} from 'src/routes/map/paintedRegions.ts'
import {SelectedPoint} from 'src/routes/map/SelectedPoint.tsx'
import {SvgStatus} from 'src/routes/map/SvgStatus.tsx'
import {
  useRegionViewer,
  type Selection,
} from 'src/routes/map/useRegionViewer.ts'
import type {GroupRecord} from './getGroupParams.ts'
import {shownCombos} from './groupCombos.ts'
import {GroupHeader} from './GroupHeader.tsx'
import {PointValues} from './PointValues.tsx'
import {sharedPhoto} from './sharedPhoto.ts'
import {UNTRANSFORMED} from './untransformed.ts'

export function GroupViewer({
  base,
  maps,
  combos,
  isEmbedded,
  selection,
  photoValue,
}: GroupRecord & {
  isEmbedded?: boolean
  selection?: Selection
  photoValue?: PhotoValue
}) {
  const photo = sharedPhoto(maps)
  const [pickedValue, setPickedValue] = usePhotoValue(photoValue)
  const {painted, legends, emptyCount} = useMemo(
    () => shownCombos({base, maps, combos}),
    [base, maps, combos]
  )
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
    selection,
    matches: (regionId, picked) =>
      !picked.length ||
      picked.some((combo) => painted[regionId]?.includes(combo)),
  })
  const selectedColors = legends.filter(({id}) =>
    painted[selected?.id ?? '']?.includes(id)
  )
  const sources = [...new Set(maps.map(({source}) => source).filter(Boolean))]

  const groupPath = `/overlay/${maps.map(({id}) => id).join()}`

  const canvas = () => {
    if (!viewBox) return <SvgStatus isLoaded={isLoaded} />
    return (
      <MapCanvas
        svgUrl={base.svgUrl}
        photoUrl={photo?.photoUrl ?? ''}
        photoValue={photo ? pickedValue : undefined}
        viewBox={viewBox}
        transform={photo?.transform ?? UNTRANSFORMED}
        outlines={outlines}
        painted={pickedPainted(painted, filters)}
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
        <GroupHeader
          maps={maps}
          path={groupPath}
          linkPath={regionPath(groupPath, selected?.id)}
        />
      )}
      <div className="map-viewer__card">
        <div className="map-viewer__stage">
          <div className="map-viewer__toolbar">
            <ZoomControls {...zoomControls} />
          </div>
          <div
            className="map-viewer__viewport zoom__viewport"
            ref={viewportRef}
          >
            {canvas()}
          </div>
          {photo ? (
            <PhotoSlider value={pickedValue} onChange={setPickedValue} />
          ) : null}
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
                    count={combos[index]?.regions.length ?? emptyCount}
                    isPicked={filters.includes(legend.id)}
                    isOutlined={legend.id === NO_DATA.id}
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
                className={`map-viewer__swatch group-viewer__point-color${id === NO_DATA.id ? ' map-viewer__swatch--outlined' : ''}`}
                style={{background: color}}
                key={id}
              />
            ))}
          >
            <PointValues maps={maps} region={selected?.id ?? ''} />
          </SelectedPoint>
        </aside>
      </div>
      {isEmbedded ? null : <MapSources source={sources.join('\n')} />}
    </div>
  )
}
