import {useRef, useState} from 'react'
import type {Point} from 'src/routes/base/calibration.ts'
import {SpecialCharButtons} from './SpecialCharButtons.tsx'
import {createLegendValue, useMapDraft} from './useMapDraft.tsx'

export function LegendWindow() {
  const {draft, update, base} = useMapDraft()
  const nameRef = useRef<HTMLInputElement>(null)
  const [hover, setHover] = useState<Point | null>(null)
  const {legends, legendArea: points, photoUrl} = draft

  const addValue = () => {
    update({legends: [...legends, createLegendValue(legends)]})
  }

  const removeValue = (id: string) => {
    const painted = Object.fromEntries(
      Object.entries(draft.painted).flatMap(([region, values]) => {
        const kept = values.filter((value) => value !== id)
        return kept.length ? [[region, kept]] : []
      })
    )
    update({legends: legends.filter((value) => value.id !== id), painted})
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

  const addPoint = (point: Point) => {
    update({legendArea: [...points, point]})
    if (points.length === 1) setHover(null)
  }

  const resetPoints = () => {
    update({legendArea: []})
    setHover(null)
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
    </>
  )

  const selectedArea =
    points.length === 2
      ? (() => {
          const x = Math.min(points[0]!.x, points[1]!.x)
          const y = Math.min(points[0]!.y, points[1]!.y)
          const width = Math.max(Math.abs(points[1]!.x - points[0]!.x), 0.01)
          const height = Math.max(Math.abs(points[1]!.y - points[0]!.y), 0.01)
          return (
            <div>
              <button className="button" type="button" onClick={resetPoints}>
                Atstatyti taškus
              </button>
              <svg
                className="map-legend__crop"
                viewBox={`${x} ${y} ${width} ${height}`}
                preserveAspectRatio="xMidYMid meet"
              >
                <defs>
                  <clipPath id="legend-clip">
                    <rect x={x} y={y} width={width} height={height} />
                  </clipPath>
                </defs>
                <image
                  href={photoUrl}
                  x={0}
                  y={0}
                  width={100}
                  height={100}
                  preserveAspectRatio="none"
                  clipPath="url(#legend-clip)"
                />
              </svg>
            </div>
          )
        })()
      : null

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
            <div
              className="map-legend__source"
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
                alt="Legendos šaltinis"
                style={{width: '100%', display: 'block', userSelect: 'none'}}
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

      {points.length === 2 ? (
        <div className="map-legend__columns">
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
