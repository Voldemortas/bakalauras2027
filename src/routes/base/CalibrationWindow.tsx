import {useRef, useState, type MouseEvent} from 'react'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {Workspace} from 'src/routes/common/Workspace.tsx'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {calibrationProblems, toViewBoxPoint} from './calibration.ts'
import {useBaseUpload} from './useBaseUpload.tsx'
import {zoomedSize} from './zoomedSize.ts'

const MARKER_SCALE = 0.007

export function CalibrationWindow() {
  const {
    svgUrl,
    viewBox,
    points,
    addPoint,
    setPointLabel,
    removePoint,
    isEditing,
    hasPointChanges,
    restorePoints,
  } = useBaseUpload()
  const [addedId, setAddedId] = useState<number | null>(null)
  const inputs = useRef(new Map<number, HTMLInputElement>())

  const {viewportRef, ...zoomControls} = useZoom()
  const {zoom} = zoomControls

  if (!viewBox) return null

  const setPoint = (event: MouseEvent<SVGSVGElement>) => {
    if (event.detail > 1) return
    const point = toViewBoxPoint(
      {x: event.clientX, y: event.clientY},
      event.currentTarget.getBoundingClientRect(),
      viewBox
    )
    if (point) setAddedId(addPoint(point))
  }

  const focusPoint = (event: MouseEvent, id: number) => {
    event.stopPropagation()
    inputs.current.get(id)?.focus()
  }

  const radius = (Math.max(viewBox.width, viewBox.height) * MARKER_SCALE) / zoom

  return (
    <Workspace
      label="Kalibravimas"
      title="Kalibravimas"
      controls={<ZoomControls {...zoomControls} />}
      canvasRef={viewportRef}
      rail={
        <>
          <details className="workspace__details base-calibration__help" open>
            <summary className="workspace__summary">Pagalba</summary>
            <p className="base-calibration__help-text">
              Spustelk žemėlapyje, kad pažymėtum tašką, ir įrašyk jo aprašymą.
            </p>
            <p className="base-calibration__help-text">
              Pažymėk bent 3 taškus. Geriausia rinktis prasmingas, lengvai
              atpažįstamas vietas, pavyzdžiui, trijų valstybių sienų sankirtą ar
              miestą.
            </p>
          </details>
          <h3 className="subheading">Kalibravimo taškai</h3>
          <ol className="point-list base-calibration__points">
            {points.map((point, index) => (
              <li key={point.id} className="point-list__item">
                <span className="base-calibration__index">{index + 1}</span>
                <input
                  ref={(input) => {
                    if (input) inputs.current.set(point.id, input)
                    return () => void inputs.current.delete(point.id)
                  }}
                  className="input"
                  type="text"
                  aria-label={`${index + 1} taško aprašymas`}
                  placeholder="Aprašymas"
                  autoFocus={point.id === addedId}
                  value={point.label}
                  onChange={(e) => setPointLabel(point.id, e.target.value)}
                />
                <button
                  className="button point-list__action"
                  type="button"
                  aria-label={`Šalinti ${index + 1} tašką`}
                  onClick={() => removePoint(point.id)}
                >
                  Šalinti
                </button>
              </li>
            ))}
          </ol>
          <p className="workspace__hint" role="status">
            {calibrationProblems(points).join(' ') || 'Taškų pakanka.'}
          </p>
          {isEditing ? (
            <button
              className="button"
              type="button"
              onClick={restorePoints}
              disabled={!hasPointChanges}
            >
              Atkurti taškus
            </button>
          ) : null}
        </>
      }
    >
      <svg
        className="base-calibration__canvas"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        style={zoomedSize(zoom)}
        onClick={setPoint}
        onMouseDown={(e) => e.preventDefault()}
      >
        <image href={svgUrl.trim()} {...viewBox} />
        {points.map((point, index) => (
          <g
            key={point.id}
            className="base-calibration__marker"
            onClick={(e) => focusPoint(e, point.id)}
          >
            <title>{point.label}</title>
            <circle
              cx={point.x}
              cy={point.y}
              r={radius}
              strokeWidth={radius / 5}
            />
            <text
              className="base-calibration__number"
              x={point.x}
              y={point.y}
              fontSize={radius * 1.4}
            >
              {index + 1}
            </text>
          </g>
        ))}
      </svg>
    </Workspace>
  )
}
