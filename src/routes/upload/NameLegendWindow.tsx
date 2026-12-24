import {useRef, useState} from 'react'
import {
  createLegendValue,
  useUpload,
  type LegendPoint,
  type LegendSet,
} from './useUpload.tsx'

export function NameLegendWindow() {
  const {data, setData} = useUpload()
  const [hover, setHover] = useState<LegendPoint | null>(null)
  const activeInputRef = useRef<HTMLInputElement | null>(null)

  const SPECIAL_CHARS = [
    {label: '·', title: 'long'},
    {label: '.', title: 'short'},
    {label: "'", title: 'palatalised'},
    {label: '’', title: 'reduced'},
    {label: 'α', title: 'reduced a'},
    {label: 'æ', title: 'æ'},
    {label: 'ə', title: 'reduced ephetentic e'},
    {label: 'э', title: 'backened e'},
    {label: 'ɜ', title: 'backened ė'},
    {label: 'ι', title: 'reduced very open i'},
    {label: 'ы', title: 'backened i'},
    {label: 'ɔ', title: 'less labialised lax o'},
    {label: 'ν', title: 'reduced very open u'},
    {label: '◌̀', title: 'gravis'},
    {label: '◌́', title: 'acute'},
    {label: '◌̃', title: 'circumflex'},
    {label: '◌̂', title: 'broken'},
    {label: '◌ᷤ', title: 's'},
    {label: '◌ᷦ', title: 'z'},
    {label: '◌ͦ', title: 'oa'},
    {label: '◌̣', title: ''},
    {label: '◌̤', title: ''},
    {label: '◌̱', title: ''},
  ]

  const insertChar = (char: string) => {
    const focused =
      document.activeElement instanceof HTMLInputElement
        ? document.activeElement
        : null
    const input = focused ?? activeInputRef.current
    if (!input) return
    const start = input.selectionStart ?? input.value.length
    const end = input.selectionEnd ?? input.value.length
    const next = input.value.slice(0, start) + char + input.value.slice(end)
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    )?.set
    setter?.call(input, next)
    input.dispatchEvent(new Event('input', {bubbles: true}))
    const pos = start + char.length
    input.focus()
    input.setSelectionRange(pos, pos)
  }

  const legendSet: LegendSet = data.legendSets[0] ?? {
    name: '',
    values: [createLegendValue(0)],
  }
  const points = legendSet.points ?? []

  const updateLegendSet = (next: LegendSet) => {
    const legendSets = [...data.legendSets]
    legendSets[0] = next
    setData({...data, legendSets})
  }

  const addValue = () => {
    updateLegendSet({
      ...legendSet,
      values: [...legendSet.values, createLegendValue(legendSet.values.length)],
    })
  }

  const removeValue = (id: string) => {
    updateLegendSet({
      ...legendSet,
      values: legendSet.values.filter((value) => value.id !== id),
    })
  }

  const updateValue = (
    id: string,
    patch: Partial<{label: string; color: string}>
  ) => {
    updateLegendSet({
      ...legendSet,
      values: legendSet.values.map((value) =>
        value.id === id ? {...value, ...patch} : value
      ),
    })
  }

  const labels = legendSet.values
    .map((value) => value.label.trim())
    .filter(Boolean)
  const hasDuplicateLabels = new Set(labels).size !== labels.length

  const addPoint = (point: LegendPoint) => {
    updateLegendSet({...legendSet, points: [...points, point]})
    if (points.length === 1) setHover(null)
  }

  const resetPoints = () => {
    updateLegendSet({...legendSet, points: []})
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

  const charButtons = (
    <div className="upload-legend__chars">
      {SPECIAL_CHARS.map((char) => (
        <button
          key={char.label + char.title}
          className="upload-button upload-legend__char"
          type="button"
          title={char.title}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() =>
            insertChar(
              char.label.startsWith('◌') ? char.label.slice(1) : char.label
            )
          }
        >
          {char.label}
        </button>
      ))}
    </div>
  )

  const valuesBlock = (
    <>
      <h3 className="upload-subheading">Legendos reikšmės</h3>
      {hasDuplicateLabels ? (
        <p className="upload-text upload-text--alert" role="alert">
          Legendos reikšmės turi būti unikalios.
        </p>
      ) : null}
      <ul className="upload-legend__values">
        {legendSet.values.map((value) => (
          <li key={value.id} className="upload-legend__value">
            <input
              className="upload-color"
              type="color"
              value={value.color}
              onChange={(e) => updateValue(value.id, {color: e.target.value})}
              aria-label={`Spalva: ${value.label || value.id}`}
            />
            <input
              type="text"
              value={value.label}
              onChange={(e) => {
                activeInputRef.current = e.currentTarget
                updateValue(value.id, {label: e.target.value})
              }}
              placeholder="Legendos reikšmė"
              className="upload-input upload-input--phonetic upload-legend__value-input"
            />
            <button
              className="upload-button upload-legend__remove"
              type="button"
              onClick={() => removeValue(value.id)}
            >
              Pašalinti
            </button>
          </li>
        ))}
      </ul>
      <button
        className="upload-button upload-button--primary upload-legend__add"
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
              <button
                className="upload-button"
                type="button"
                onClick={resetPoints}
              >
                Atstatyti taškus
              </button>
              <svg
                className="upload-legend__crop"
                viewBox={`${x} ${y} ${width} ${height}`}
                preserveAspectRatio="xMidYMid meet"
              >
                <defs>
                  <clipPath id="legend-clip">
                    <rect x={x} y={y} width={width} height={height} />
                  </clipPath>
                </defs>
                <image
                  href={data.imageUrl}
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
    <section className="upload-panel" aria-label="Pavadinimas ir legenda">
      <h2 className="upload-heading">Pavadinimas ir legenda</h2>

      {points.length === 2 ? null : (
        <div className="upload-card">
          <h3 className="upload-subheading">Legendos sritis</h3>
          <p className="upload-text">
            Pažymėk 2 priešingus kampus legendos srityje paveikslėlyje.
          </p>
          {data.imageUrl ? (
            <div
              className="upload-legend__source"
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
                src={data.imageUrl}
                className="upload-legend__image"
                alt="Legendos šaltinis"
                style={{width: '100%', display: 'block', userSelect: 'none'}}
                draggable={false}
              />
              <svg
                className="upload-legend__overlay"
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
            <p className="upload-text">
              Nėra paveikslo URL (nustatyk „Įkėlimas ir derinimas“ lange).
            </p>
          )}
        </div>
      )}

      <div className="upload-card">
        {charButtons}
        <label className="upload-label upload-label--stacked">
          Žemėlapio (legendos) pavadinimas
          <input
            type="text"
            value={data.mapName}
            onChange={(e) => {
              activeInputRef.current = e.currentTarget
              setData({...data, mapName: e.target.value})
            }}
            className="upload-input upload-input--phonetic"
          />
        </label>
      </div>

      {points.length === 2 ? (
        <div className="upload-legend__columns">
          <div className="upload-card">
            <h3 className="upload-subheading">Legendos sritis</h3>
            {selectedArea}
          </div>
          <div className="upload-card">{valuesBlock}</div>
        </div>
      ) : (
        <div className="upload-card">{valuesBlock}</div>
      )}
    </section>
  )
}
