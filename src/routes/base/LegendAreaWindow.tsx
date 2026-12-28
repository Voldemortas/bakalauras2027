import {useState, type MouseEvent} from 'react'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {Workspace} from 'src/routes/common/Workspace.tsx'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {toViewBoxPoint, type Point} from './calibration.ts'
import {areaRect} from './legendArea.ts'
import {useBaseForm} from './useBaseForm.tsx'
import {zoomedSize} from './zoomedSize.ts'

const COMBINING_URL = 'https://en.wikipedia.org/wiki/Combining_character'

export function LegendAreaWindow() {
  const {
    svgUrl,
    viewBox,
    legendArea,
    setLegendArea,
    specialCharacters,
    setSpecialCharacters,
  } = useBaseForm()
  const [corner, setCorner] = useState<Point | null>(null)
  const [hover, setHover] = useState<Point | null>(null)
  const {viewportRef, ...zoomControls} = useZoom()
  const {zoom} = zoomControls

  if (!viewBox) return null

  const pointAt = (event: MouseEvent<SVGSVGElement>) =>
    toViewBoxPoint(
      {x: event.clientX, y: event.clientY},
      event.currentTarget.getBoundingClientRect(),
      viewBox
    )

  const markCorner = (event: MouseEvent<SVGSVGElement>) => {
    if (event.detail > 1) return
    const point = pointAt(event)
    if (!point) return
    if (!corner) return setCorner(point)
    setLegendArea([corner, point])
    setCorner(null)
    setHover(null)
  }

  const showWholeMap = () => {
    setLegendArea(null)
    setCorner(null)
    setHover(null)
  }

  const corners = corner ? hover && [corner, hover] : legendArea
  const selection = corners && areaRect(corners, viewBox)

  return (
    <Workspace
      label="Legenda"
      title="Legenda"
      controls={<ZoomControls {...zoomControls} />}
      canvasRef={viewportRef}
      rail={
        <>
          <h3 className="subheading">Legendos sritis</h3>
          <p className="base-legend__text" role="status">
            {corner
              ? 'Spustelk priešingą srities kampą.'
              : 'Spustelk du priešingus srities kampus žemėlapyje.'}
          </p>
          <button
            className="button"
            type="button"
            onClick={showWholeMap}
            disabled={!legendArea && !corner}
          >
            Visas žemėlapis
          </button>
          <label className="workspace__label">
            Specialieji rašmenys
            <input
              className="input"
              type="text"
              aria-label="Specialieji rašmenys"
              value={specialCharacters}
              onChange={(e) => setSpecialCharacters(e.target.value)}
            />
          </label>
          <p className="base-legend__text">
            Rašmenis atskirk tarpais. Diakritinius ženklus gali rašyti ant ◌,
            pavyzdžiui, ◌̀ (žr.{' '}
            <a href={COMBINING_URL} target="_blank" rel="noreferrer">
              jungiamuosius rašmenis
            </a>
            ).
          </p>
        </>
      }
    >
      <svg
        className="base-legend__canvas"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        style={zoomedSize(zoom)}
        onClick={markCorner}
        onMouseMove={(e) => corner && setHover(pointAt(e))}
        onMouseLeave={() => setHover(null)}
        onMouseDown={(e) => e.preventDefault()}
      >
        <image href={svgUrl.trim()} {...viewBox} />
        <rect
          className="base-legend__border"
          {...viewBox}
          vectorEffect="non-scaling-stroke"
        />
        {selection ? (
          <rect className="base-legend__preview" {...selection} />
        ) : null}
      </svg>
    </Workspace>
  )
}
