import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {MapCanvas} from 'src/routes/map/MapCanvas.tsx'
import {MapSources} from 'src/routes/map/MapSources.tsx'
import {
  PhotoSlider,
  usePhotoValue,
  type PhotoValue,
} from 'src/routes/map/PhotoSlider.tsx'
import {SelectedPoint} from 'src/routes/map/SelectedPoint.tsx'
import {SvgStatus} from 'src/routes/map/SvgStatus.tsx'
import {
  useRegionViewer,
  type Selection,
} from 'src/routes/map/useRegionViewer.ts'
import type {Group} from './getGroupParams.ts'
import {GroupHeader} from './GroupHeader.tsx'
import {PointValues} from './PointValues.tsx'
import {
  MAX_SCORE,
  regionScores,
  scoreId,
  scorePainted,
  scoreValues,
} from './regionScores.ts'
import {sharedPhoto} from './sharedPhoto.ts'
import {UNTRANSFORMED} from './untransformed.ts'

export function RegionViewer({
  base,
  maps,
  region,
  isEmbedded,
  selection,
  photoValue,
}: Group & {
  region?: string
  isEmbedded?: boolean
  selection?: Selection
  photoValue?: PhotoValue
}) {
  const photo = sharedPhoto(maps)
  const [pickedValue, setPickedValue] = usePhotoValue(photoValue)
  const {
    isLoaded,
    viewBox,
    viewportRef,
    zoomControls,
    style,
    outlines,
    selected,
    toggleSelected,
    deselect,
  } = useRegionViewer({
    base,
    matches: () => true,
    initialSelected: region,
    selection,
  })
  const scores = selected
    ? regionScores(
        maps,
        base.regions.map(({id}) => id),
        selected.id
      )
    : {}
  const highest = selected ? scores[selected.id]! : 0
  const isTooHigh = highest > MAX_SCORE
  const values = isTooHigh ? [] : scoreValues(highest)
  const counts = Object.values(scores)
  const found = values
    .map((value) => ({
      ...value,
      count: counts.filter((score) => scoreId(score) === value.id).length,
    }))
    .filter(({count}) => count)
    .reverse()
  const sources = [...new Set(maps.map(({source}) => source).filter(Boolean))]
  const groupPath = `/similarity/${maps.map(({id}) => id).join()}`
  const isPointShared = selected !== undefined && !isTooHigh

  const canvas = () => {
    if (!viewBox) return <SvgStatus isLoaded={isLoaded} />
    return (
      <MapCanvas
        svgUrl={base.svgUrl}
        photoUrl={photo?.photoUrl ?? ''}
        photoValue={photo ? pickedValue : undefined}
        viewBox={viewBox}
        transform={photo?.transform ?? UNTRANSFORMED}
        outlines={outlines.map((outline) =>
          selected
            ? {
                ...outline,
                name: `${outline.name}: ${scores[outline.id]} / ${highest}`,
              }
            : outline
        )}
        painted={isTooHigh ? {} : scorePainted(scores)}
        title={base.name}
        legends={values}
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
          path={isPointShared ? `${groupPath}/${selected.id}` : groupPath}
          isDataOnly={!isPointShared}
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
            <h2 className="subheading">Panašumas</h2>
            {isTooHigh ? (
              <p className="error-message" role="alert">
                Šio punkto suma didesnė nei {MAX_SCORE}.
              </p>
            ) : selected ? (
              <ul className="map-viewer__list">
                {found.map((value) => (
                  <li className="map-viewer__legend" key={value.id}>
                    <span
                      className="map-viewer__swatch"
                      style={{background: value.color}}
                    />
                    <span className="map-viewer__legend-label">
                      {value.label}
                    </span>
                    <span className="map-viewer__count" title="Punktų skaičius">
                      {value.count}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="map-viewer__hint">
                Spustelk punktą, su kuriuo lyginti.
              </p>
            )}
          </section>
          <SelectedPoint region={selected} onDeselect={deselect}>
            <PointValues maps={maps} region={selected?.id ?? ''} />
          </SelectedPoint>
        </aside>
      </div>
      {isEmbedded ? null : <MapSources source={sources.join('\n')} />}
    </div>
  )
}
