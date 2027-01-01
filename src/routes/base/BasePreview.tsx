import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import type {BaseDraft, BaseRecord} from './baseDraft.ts'
import {CalibrationMarker, markerRadius} from './CalibrationMarker.tsx'
import {DeleteBaseButton} from './DeleteBaseButton.tsx'
import {areaRect} from './legendArea.ts'
import {useLoadSvg} from './useLoadSvg.ts'
import {zoomedSize} from './zoomedSize.ts'

function BaseMap({
  svgUrl,
  points,
  legendArea,
}: Pick<BaseDraft, 'svgUrl' | 'points' | 'legendArea'>) {
  const loaded = useLoadSvg(svgUrl)
  const {viewportRef, ...zoomControls} = useZoom()
  const {zoom} = zoomControls

  if (!loaded) {
    return <p className="base-preview__status">Įkeliama…</p>
  }
  const viewBox = loaded.svg?.viewBox
  if (!viewBox) {
    return (
      <p className="error-message" role="alert">
        Nepavyko įkelti SVG.
      </p>
    )
  }

  const radius = markerRadius(viewBox, zoom)
  const middle = viewBox.x + viewBox.width / 2

  return (
    <div className="base-preview__map">
      <ZoomControls {...zoomControls} />
      <div className="workspace__canvas zoom__viewport" ref={viewportRef}>
        <svg
          className="base-preview__canvas"
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
          style={zoomedSize(zoom)}
        >
          <image href={svgUrl} {...viewBox} />
          <rect
            className="base-preview__area"
            {...areaRect(legendArea, viewBox)}
            vectorEffect="non-scaling-stroke"
          />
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

export default function BasePreview({id, base, userMapCount}: BaseRecord) {
  const {name, svgUrl, isPublished, regions, points} = base
  const {legendArea, specialCharacters} = base

  return (
    <main className="base-preview container">
      <div className="base-preview__header">
        <h1 className="heading base-preview__title">{name}</h1>
        <div className="base-preview__actions">
          <a className="button" href="/base/list">
            Grįžti į sąrašą
          </a>
          <a className="button" href={`/base/${id}/edit`}>
            Redaguoti
          </a>
          <DeleteBaseButton
            id={id}
            name={name}
            userMapCount={userMapCount}
            onDeleted={() => window.location.assign('/base/list')}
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
        <div className="base-preview__row">
          <dt className="base-preview__term">Specialieji rašmenys</dt>
          <dd className="base-preview__value">{specialCharacters || '–'}</dd>
        </div>
      </dl>
      <BaseMap svgUrl={svgUrl} points={points} legendArea={legendArea} />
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
