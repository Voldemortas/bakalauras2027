import {useRef, useState, type SyntheticEvent} from 'react'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import type {Point} from 'src/routes/base/calibration.ts'
import {plural} from 'src/routes/common/plural.ts'
import {NO_DATA} from './noData.ts'
import {forgetValue} from './paintHistory.ts'
import {SpecialCharButtons} from './SpecialCharButtons.tsx'
import {createLegendValue, useMapDraft} from './useMapDraft.tsx'

const WIDE_RATIO = 1.2

export function LegendWindow() {
  const {draft, update, base} = useMapDraft()
  const nameRef = useRef<HTMLInputElement>(null)
  const [hover, setHover] = useState<Point | null>(null)
  const {legends, legendArea: points, photoUrl} = draft
  const [photo, setPhoto] = useState({url: '', width: 100, height: 100})
  const size = photo.url === photoUrl ? photo : {width: 100, height: 100}

  const measure = (event: SyntheticEvent<HTMLImageElement>) => {
    const {naturalWidth, naturalHeight} = event.currentTarget
    if (!naturalWidth || !naturalHeight) return
    setPhoto({url: photoUrl, width: naturalWidth, height: naturalHeight})
  }

  const addValue = () => {
    update({legends: [...legends, createLegendValue(legends)]})
  }

  const removeValue = (id: string) => {
    const count = Object.values(draft.painted).filter((values) =>
      values.includes(id)
    ).length
    if (
      count &&
      !window.confirm(
        `Ši reikšmė bus pašalinta iš ${count} ${plural(count, 'regiono', 'regionų', 'regionų')}. Tęsti?`
      )
    ) {
      return
    }
    update((previous) => ({
      ...forgetValue(previous, id),
      legends: previous.legends.filter((value) => value.id !== id),
    }))
  }

  const updateValue = (
    id: string,
    patch: Partial<{label: string; color: string}>
  ) => {
    update({
      legends: legends.map((value) =>
        value.id === id ? {...value, ...patch} : value
      ),
    })
  }

  const labels = legends.map((value) => value.label.trim()).filter(Boolean)
  const hasDuplicateLabels = new Set(labels).size !== labels.length

  const {viewportRef, ...zoomControls} = useZoom()

  const addPoint = (point: Point) => {
    update({legendArea: [...points, point]})
    if (points.length === 1) setHover(null)
  }

  const resetPoints = () => {
    update({legendArea: []})
    setHover(null)
    zoomControls.resetZoom()
  }

  const previewRect = (() => {
    if (points.length !== 1 || !hover) return null
    const x = Math.min(points[0]!.x, hover.x)
    const y = Math.min(points[0]!.y, hover.y)
    const width = Math.abs(hover.x - points[0]!.x)
    const height = Math.abs(hover.y - points[0]!.y)
    return {x, y, width, height}
  })()

  const valuesBlock = (
    <>
      <h3 className="subheading">Legendos reikšmės</h3>
      {hasDuplicateLabels ? (
        <p className="map-text map-text--alert" role="alert">
          Legendos reikšmės turi būti unikalios.
        </p>
      ) : null}
      <ul className="map-legend__values">
        {legends.map((value) => (
          <li key={value.id} className="map-legend__value">
            <input
              className="map-color"
              type="color"
              value={value.color}
              onChange={(e) => updateValue(value.id, {color: e.target.value})}
              aria-label={`Spalva: ${value.label || value.id}`}
            />
            <input
              type="text"
              value={value.label}
              onChange={(e) => {
                updateValue(value.id, {label: e.target.value})
              }}
              placeholder="Legendos reikšmė"
              className="input input--phonetic map-legend__value-input"
            />
            <button
              className="button map-legend__remove"
              type="button"
              onClick={() => removeValue(value.id)}
            >
              Pašalinti
            </button>
          </li>
        ))}
      </ul>
      <button
        className="button button--primary map-legend__add"
        type="button"
        onClick={addValue}
      >
        Pridėti reikšmę
      </button>
      <label className="map-label">
        <input
          className="map-checkbox"
          type="checkbox"
          name="showNoData"
          checked={draft.showNoData}
          onChange={(e) => update({showNoData: e.target.checked})}
        />{' '}
        Rodyti nenudažytus regionus kaip „{NO_DATA.label}“
      </label>
    </>
  )

  const crop = (() => {
    if (points.length !== 2) return null
    const [first, second] = points as [Point, Point]
    const scaleX = size.width / 100
    const scaleY = size.height / 100
    return {
      x: Math.min(first.x, second.x) * scaleX,
      y: Math.min(first.y, second.y) * scaleY,
      width: Math.max(Math.abs(second.x - first.x) * scaleX, 0.01),
      height: Math.max(Math.abs(second.y - first.y) * scaleY, 0.01),
    }
  })()
  const isWide = crop !== null && crop.width > crop.height * WIDE_RATIO

  const selectedArea = crop ? (
    <div>
      <button className="button" type="button" onClick={resetPoints}>
        Atstatyti taškus
      </button>
      <img
        className="map-legend__probe"
        src={photoUrl}
        alt=""
        hidden
        onLoad={measure}
      />
      <svg
        className={
          isWide
            ? 'map-legend__crop map-legend__crop--wide'
            : 'map-legend__crop'
        }
        viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <clipPath id="legend-clip">
            <rect {...crop} />
          </clipPath>
        </defs>
        <image
          href={photoUrl}
          x={0}
          y={0}
          width={size.width}
          height={size.height}
          preserveAspectRatio="none"
          clipPath="url(#legend-clip)"
        />
      </svg>
    </div>
  ) : null

  return (
    <section className="map-panel" aria-label="Pavadinimas ir legenda">
      <h2 className="heading">Pavadinimas ir legenda</h2>

      {points.length === 2 ? null : (
        <div className="map-card">
          <h3 className="subheading">Legendos sritis</h3>
          <p className="map-text">
            Pažymėk 2 priešingus kampus legendos srityje paveikslėlyje.
          </p>
          {photoUrl ? (
            <>
              <ZoomControls {...zoomControls} />
              <div
                className="map-legend__viewport zoom__viewport"
                ref={viewportRef}
              >
                <div
                  className="map-legend__source"
                  data-map=""
                  style={{
                    width: `calc(min(900px, 100%) * ${zoomControls.zoom})`,
                  }}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    addPoint({
                      x: ((e.clientX - rect.left) / rect.width) * 100,
                      y: ((e.clientY - rect.top) / rect.height) * 100,
                    })
                  }}
                  onMouseMove={(e) => {
                    if (points.length !== 1) return
                    const rect = e.currentTarget.getBoundingClientRect()
                    setHover({
                      x: ((e.clientX - rect.left) / rect.width) * 100,
                      y: ((e.clientY - rect.top) / rect.height) * 100,
                    })
                  }}
                  onMouseLeave={() => setHover(null)}
                >
                  <img
                    src={photoUrl}
                    className="map-legend__image"
                    onLoad={measure}
                    alt="Legendos šaltinis"
                    style={{
                      width: '100%',
                      display: 'block',
                      userSelect: 'none',
                    }}
                    draggable={false}
                  />
                  <svg
                    className="map-legend__overlay"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                  >
                    {previewRect ? (
                      <rect
                        x={previewRect.x}
                        y={previewRect.y}
                        width={previewRect.width}
                        height={previewRect.height}
                        fill="rgba(255,255,0,0.25)"
                      />
                    ) : null}
                  </svg>
                </div>
              </div>
            </>
          ) : (
            <p className="map-text">
              Nėra paveikslo URL (nustatyk „Įkėlimas ir derinimas“ lange).
            </p>
          )}
        </div>
      )}

      <div className="map-card">
        <SpecialCharButtons
          chars={base?.specialCharacters ?? ''}
          fallbackRef={nameRef}
        />
        <label className="map-label map-label--stacked">
          Žemėlapio (legendos) pavadinimas
          <input
            ref={nameRef}
            type="text"
            value={draft.name}
            onChange={(e) => {
              update({name: e.target.value})
            }}
            className="input input--phonetic map-legend__name"
          />
        </label>
      </div>

      {crop ? (
        <div className={isWide ? 'map-legend__rows' : 'map-legend__columns'}>
          <div className="map-card">
            <h3 className="subheading">Legendos sritis</h3>
            {selectedArea}
          </div>
          <div className="map-card">{valuesBlock}</div>
        </div>
      ) : (
        <div className="map-card">{valuesBlock}</div>
      )}
    </section>
  )
}
