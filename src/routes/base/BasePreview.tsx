import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import type {BaseDraft} from './baseDraft.ts'
import {CalibrationMarker, markerRadius} from './CalibrationMarker.tsx'
import {DeleteBaseButton} from './DeleteBaseButton.tsx'
import type {SavedBase} from './useBaseUpload.tsx'
import {useLoadSvg} from './useLoadSvg.ts'
import {zoomedSize} from './zoomedSize.ts'

function BaseMap({svgUrl, points}: Pick<BaseDraft, 'svgUrl' | 'points'>) {
  const loaded = useLoadSvg(svgUrl)
  const {viewportRef, ...zoomControls} = useZoom()
  const {zoom} = zoomControls

  if (!loaded) {
    return <p className="base-preview__status">Įkeliama…</p>
  }
  const viewBox = loaded.svg?.viewBox
  if (!viewBox) {
    return (
      <p className="base-preview__error" role="alert">
        Nepavyko įkelti SVG.
      </p>
    )
  }

  const radius = markerRadius(viewBox, zoom)
  const middle = viewBox.x + viewBox.width / 2

  return (
    <div className="base-preview__map">
      <ZoomControls {...zoomControls} />
      <div className="workspace__canvas" ref={viewportRef}>
        <svg
          className="base-preview__canvas"
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
          style={zoomedSize(zoom)}
        >
          <image href={svgUrl} {...viewBox} />
          {points.map((point, index) => {
            const isRight = point.x > middle
            return (
              <CalibrationMarker
                key={index}
                point={point}
                number={index + 1}
                radius={radius}
              >
                <text
                  className="base-preview__label"
                  x={point.x + (isRight ? -1.5 : 1.5) * radius}
                  y={point.y}
                  textAnchor={isRight ? 'end' : 'start'}
                  fontSize={radius * 1.6}
                  strokeWidth={radius / 2}
                >
                  {point.label}
                </text>
              </CalibrationMarker>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export default function BasePreview({id, base, userMapCount}: SavedBase) {
  const {name, svgUrl, isPublished, regions, points} = base

  return (
    <main className="base-preview">
      <div className="base-preview__header">
        <h1 className="heading base-preview__title">{name}</h1>
        <div className="base-preview__actions">
          <a className="button base-preview__link" href="/base">
            Grįžti į sąrašą
          </a>
          <a className="button base-preview__link" href={`/base/${id}/edit`}>
            Redaguoti
          </a>
          <DeleteBaseButton
            id={id}
            name={name}
            userMapCount={userMapCount}
            onDeleted={() => window.location.assign('/base')}
          />
        </div>
      </div>
      <dl className="base-preview__summary">
        <div className="base-preview__row">
          <dt className="base-preview__term">SVG nuoroda</dt>
          <dd className="base-preview__value">
            <a href={svgUrl}>{svgUrl}</a>
          </dd>
        </div>
        <div className="base-preview__row">
          <dt className="base-preview__term">Paskelbtas</dt>
          <dd className="base-preview__value">{isPublished ? 'Taip' : 'Ne'}</dd>
        </div>
      </dl>
      <BaseMap svgUrl={svgUrl} points={points} />
      <h2 className="subheading">Kalibravimo taškai</h2>
      <ol className="base-preview__points">
        {points.map((point, index) => (
          <li key={index} className="base-preview__point">
            {point.label}
          </li>
        ))}
      </ol>
      <p className="base-preview__count">Regionų: {regions.length}</p>
      <div className="base-preview__scroll">
        <table className="base-preview__table">
          <thead>
            <tr>
              <th className="base-preview__heading" scope="col">
                Kodas
              </th>
              <th className="base-preview__heading" scope="col">
                Pavadinimas
              </th>
            </tr>
          </thead>
          <tbody>
            {regions.map((region) => (
              <tr key={region.code}>
                <th className="base-preview__code" scope="row">
                  {region.code}
                </th>
                <td className="base-preview__cell">{region.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}
