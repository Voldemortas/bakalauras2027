import {useEffect, useState, type MouseEvent} from 'react'
import {toViewBoxPoint, type Point} from 'src/routes/base/calibration.ts'
import {markerRadius} from 'src/routes/base/CalibrationMarker.tsx'
import {zoomedSize} from 'src/routes/base/zoomedSize.ts'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {Workspace} from 'src/routes/common/Workspace.tsx'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {updateTransformFromPoints} from './alignment.ts'
import type {MapTransform} from './mapDraft.ts'
import {BaseImage, Photo, viewBoxAttribute} from './svgHelpers.tsx'
import {useMapDraft} from './useMapDraft.tsx'

const FIELDS: {key: keyof MapTransform; label: string; step?: string}[] = [
  {key: 'xOffset', label: 'X poslinkis'},
  {key: 'yOffset', label: 'Y poslinkis'},
  {key: 'scaleX', label: 'X mastelis', step: '0.01'},
  {key: 'scaleY', label: 'Y mastelis', step: '0.01'},
  {key: 'rotation', label: 'Pasukimas (°)', step: '0.1'},
]

export function AdjustWindow() {
  const {
    bases,
    base,
    viewBox,
    hasSvgFailed,
    draft,
    update,
    selectBase,
    resetAlignment,
    isEditing,
    hasSavedAlignment,
  } = useMapDraft()
  const [activeIndex, setActiveIndex] = useState<number | null>(
    hasSavedAlignment ? null : 0
  )
  const {viewportRef, ...zoomControls} = useZoom({source: base?.svgUrl})
  const {zoom} = zoomControls
  const {alignmentPoints: points, transform, photoUrl} = draft

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const movePoint = (index: number, overlay: Point) => {
    const alignmentPoints = points.map((point, i) =>
      i === index ? {...point, overlay} : point
    )
    update({
      alignmentPoints,
      transform: updateTransformFromPoints(alignmentPoints, transform),
    })
  }

  const markOnMap = (event: MouseEvent<SVGSVGElement>) => {
    if (activeIndex === null || !photoUrl || !viewBox) return
    const point = toViewBoxPoint(
      {x: event.clientX, y: event.clientY},
      event.currentTarget.getBoundingClientRect(),
      viewBox
    )
    if (point) movePoint(activeIndex, point)
  }

  const setField = (key: keyof MapTransform, raw: string) => {
    const value = Number(raw)
    if (raw === '' || !Number.isFinite(value)) return
    if (value === 0 && key.startsWith('scale')) return
    update({transform: {...transform, [key]: value}})
  }

  return (
    <Workspace
      label="Įkėlimas ir derinimas"
      title="Įkėlimas ir derinimas"
      controls={<ZoomControls {...zoomControls} />}
      canvasRef={viewportRef}
      rail={
        <>
          <label className="workspace__label">
            Pagrindas
            <select
              className="input"
              aria-label="Pagrindas"
              value={base?.id ?? ''}
              disabled={isEditing}
              onChange={(e) => selectBase(e.target.value)}
            >
              <option value="" disabled>
                Pasirink pagrindą
              </option>
              {bases.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>

          <details className="workspace__details" open>
            <summary className="workspace__summary">Pagalba</summary>
            <p className="map-text workspace__hint">
              Pirmiausia apžiūrėk žemėlapį. Jei matai neatitikimų, pasirink
              tašką sąraše ir spustelk atitinkamą vietą uždėtame žemėlapyje.
            </p>
          </details>

          <label className="workspace__label">
            Žemėlapio paveikslo URL
            <input
              className="input"
              type="url"
              value={photoUrl}
              onChange={(e) => update({photoUrl: e.target.value})}
              placeholder="https://..."
            />
          </label>

          <div className="workspace__header">
            <h3 className="subheading">Atraminių taškų žymėjimas</h3>
            <button
              className="button"
              type="button"
              onClick={() => {
                resetAlignment()
                setActiveIndex(null)
              }}
            >
              Atstatyti taškus
            </button>
          </div>

          <ul className="point-list">
            {points.map((point, index) => {
              const isActive = index === activeIndex
              return (
                <li
                  key={index}
                  className={
                    isActive
                      ? 'point-list__item point-list__item--active'
                      : 'point-list__item'
                  }
                >
                  <button
                    className={
                      isActive
                        ? 'button map-adjust__point-name map-adjust__point-name--active'
                        : 'button map-adjust__point-name'
                    }
                    type="button"
                    onClick={() => setActiveIndex(isActive ? null : index)}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    {point.label}
                  </button>
                  <button
                    className="button point-list__action"
                    type="button"
                    onClick={() => {
                      movePoint(index, point.base)
                      if (isActive) setActiveIndex(null)
                    }}
                  >
                    Atstatyti
                  </button>
                </li>
              )
            })}
          </ul>

          <details className="workspace__details">
            <summary className="workspace__summary">
              Transformacijos reikšmės (rankinis nustatymas)
            </summary>
            <div className="map-adjust__fields">
              {FIELDS.map(({key, label, step}) => (
                <label key={key} className="workspace__label">
                  {label}
                  <input
                    className="input"
                    type="number"
                    name={key}
                    step={step}
                    value={transform[key]}
                    onChange={(e) => setField(key, e.target.value)}
                  />
                </label>
              ))}
            </div>
          </details>
        </>
      }
    >
      {hasSvgFailed ? (
        <p className="error-message" role="alert">
          Nepavyko įkelti SVG.
        </p>
      ) : !base ? (
        <p className="map-text">Pasirink pagrindą.</p>
      ) : !viewBox ? (
        <p className="map-text">Įkeliama…</p>
      ) : (
        <svg
          className={
            activeIndex === null || !photoUrl
              ? 'map-canvas__svg'
              : 'map-canvas__svg map-canvas__svg--marking'
          }
          viewBox={viewBoxAttribute(viewBox)}
          style={zoomedSize(zoom)}
          onClick={markOnMap}
        >
          <BaseImage
            url={base.svgUrl}
            viewBox={viewBox}
            transform={transform}
          />
          <Photo url={photoUrl} viewBox={viewBox} opacity={0.5} />
          {points.map((point, index) => (
            <circle
              key={index}
              className={
                index === activeIndex
                  ? 'map-adjust__marker map-adjust__marker--active'
                  : 'map-adjust__marker'
              }
              cx={point.overlay.x}
              cy={point.overlay.y}
              r={markerRadius(viewBox, zoom)}
              vectorEffect="non-scaling-stroke"
            >
              <title>{point.label}</title>
            </circle>
          ))}
        </svg>
      )}
    </Workspace>
  )
}
