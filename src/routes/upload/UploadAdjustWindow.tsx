import {useEffect, useState} from 'react'
import {updateTransformFromPoints} from './alignment.ts'
import {useUpload} from './useUpload.tsx'

import {MAP_H, MAP_W} from './mapConstants.ts'
const MIN_ZOOM = 0.2
const MAX_ZOOM = 10
const ZOOM_STEP = 0.2
const DEFAULT_ZOOM = 1

const HELP_OPEN_KEY = 'upload-help-open'

function readHelpOpen(): boolean {
  return localStorage.getItem(HELP_OPEN_KEY) !== 'false'
}

export function UploadAdjustWindow() {
  const {data, setData} = useUpload()
  const [activePointId, setActivePointId] = useState<string>(
    data.alignmentPoints[0]?.id ?? ''
  )
  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const [helpOpen, setHelpOpen] = useState<boolean>(readHelpOpen)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePointId('')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    localStorage.setItem(HELP_OPEN_KEY, String(helpOpen))
  }, [helpOpen])

  const activePoint = data.alignmentPoints.find(
    (point) => point.id === activePointId
  )

  return (
    <section aria-label="Įkėlimas ir derinimas">
      <h2>Įkėlimas ir derinimas</h2>

      <details
        open={helpOpen}
        onToggle={(e) =>
          setHelpOpen((e.currentTarget as HTMLDetailsElement).open)
        }
      >
        <summary>Pagalba</summary>
        <p>
          Pirmiausia apžiūrėk žemėlapį. Jei matai neatitikimų, pasirink tašką
          sąraše ir spustelk atitinkamą vietą uždėtame žemėlapyje.
        </p>
        <ol>
          {data.alignmentPoints.map((point) => (
            <li key={point.id}>{point.label}</li>
          ))}
        </ol>
        {/* TODO: pridėti pagalbinį paveikslėlį su pažymėtais taškais */}
      </details>

      <label>
        Žemėlapio paveikslo URL
        <input
          type="url"
          value={data.imageUrl}
          onChange={(e) => setData({...data, imageUrl: e.target.value})}
          placeholder="https://..."
        />
      </label>

      <h3>Atraminių taškų žymėjimas</h3>
      <p>
        Pasirink tašką, tada spustelk atitinkamą vietą ant uždėto žemėlapio.
      </p>
      <button
        type="button"
        onClick={() => {
          setData({
            ...data,
            alignmentPoints: data.alignmentPoints.map((point) => ({
              ...point,
              overlay: {x: point.base.x, y: point.base.y},
            })),
            transform: {
              xOffset: 0,
              yOffset: 0,
              scaleX: 1,
              scaleY: 1,
              rotation: 0,
            },
          })
          setActivePointId('')
        }}
      >
        Atstatyti taškus
      </button>

      <ul>
        {data.alignmentPoints.map((point) => (
          <li key={point.id}>
            <button
              type="button"
              onClick={() =>
                setActivePointId((id) => (id === point.id ? '' : point.id))
              }
              aria-current={point.id === activePointId ? 'true' : undefined}
              style={{
                fontWeight: point.id === activePointId ? 'bold' : undefined,
                outline:
                  point.id === activePointId ? '2px solid #000' : undefined,
              }}
            >
              {point.id === activePointId ? '▶ ' : ''}
              {point.label}
            </button>
            {point.overlay ? '' : ' → nepažymėta'}
            <button
              type="button"
              onClick={() => {
                const alignmentPoints = data.alignmentPoints.map((p) =>
                  p.id === point.id
                    ? {...p, overlay: {x: p.base.x, y: p.base.y}}
                    : p
                )
                setData({
                  ...data,
                  alignmentPoints,
                  transform: updateTransformFromPoints(
                    alignmentPoints,
                    data.transform
                  ),
                })
                if (activePointId === point.id) setActivePointId('')
              }}
            >
              Atstatyti
            </button>
          </li>
        ))}
      </ul>

      <details>
        <summary>Transformacijos reikšmės (rankinis nustatymas)</summary>
        <div>
          <label>
            X poslinkis
            <input
              type="number"
              value={data.transform.xOffset}
              onChange={(e) => {
                const raw = e.target.value
                if (raw === '') return
                const n = Number(raw)
                if (!Number.isFinite(n)) return
                setData({...data, transform: {...data.transform, xOffset: n}})
              }}
            />
          </label>
          <label>
            Y poslinkis
            <input
              type="number"
              value={data.transform.yOffset}
              onChange={(e) => {
                const raw = e.target.value
                if (raw === '') return
                const n = Number(raw)
                if (!Number.isFinite(n)) return
                setData({...data, transform: {...data.transform, yOffset: n}})
              }}
            />
          </label>
          <label>
            X mastelis
            <input
              type="number"
              step="0.01"
              value={data.transform.scaleX}
              onChange={(e) => {
                const raw = e.target.value
                if (raw === '') return
                const n = Number(raw)
                if (!Number.isFinite(n) || n === 0) return
                setData({...data, transform: {...data.transform, scaleX: n}})
              }}
            />
          </label>
          <label>
            Y mastelis
            <input
              type="number"
              step="0.01"
              value={data.transform.scaleY}
              onChange={(e) => {
                const raw = e.target.value
                if (raw === '') return
                const n = Number(raw)
                if (!Number.isFinite(n) || n === 0) return
                setData({...data, transform: {...data.transform, scaleY: n}})
              }}
            />
          </label>
          <label>
            Pasukimas (°)
            <input
              type="number"
              step="0.1"
              value={data.transform.rotation}
              onChange={(e) => {
                const raw = e.target.value
                if (raw === '') return
                const n = Number(raw)
                if (!Number.isFinite(n)) return
                setData({...data, transform: {...data.transform, rotation: n}})
              }}
            />
          </label>
        </div>
      </details>

      <div>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP))}
        >
          -
        </button>
        <button type="button" onClick={() => setZoom(DEFAULT_ZOOM)}>
          100%
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP))}
        >
          +
        </button>
        <span>{Math.round(zoom * 100)}%</span>
      </div>
      <div style={{position: 'relative', width: '100%', overflow: 'auto'}}>
        <div
          style={{
            position: 'relative',
            width: `${zoom * 100}%`,
            transformOrigin: '0 0',
          }}
        >
          <img
            src="/assets/base.svg"
            alt="Bazinis žemėlapis"
            style={{
              width: '100%',
              display: 'block',
              transformOrigin: '0 0',
              transform: `translate(${(data.transform.xOffset / MAP_W) * 100}%, ${(data.transform.yOffset / MAP_H) * 100}%) rotate(${data.transform.rotation}deg) scale(${data.transform.scaleX}, ${data.transform.scaleY})`,
            }}
          />
          {data.imageUrl ? (
            <img
              src={data.imageUrl}
              alt="Uždedamas žemėlapis"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                opacity: 0.5,
                cursor: activePoint ? 'crosshair' : 'default',
              }}
              onClick={(e) => {
                if (!activePoint) return
                const rect = e.currentTarget.getBoundingClientRect()
                const x = ((e.clientX - rect.left) / rect.width) * MAP_W
                const y = ((e.clientY - rect.top) / rect.height) * MAP_H
                const alignmentPoints = data.alignmentPoints.map((point) =>
                  point.id === activePoint.id
                    ? {...point, overlay: {x, y}}
                    : point
                )
                setData({
                  ...data,
                  alignmentPoints,
                  transform: updateTransformFromPoints(
                    alignmentPoints,
                    data.transform
                  ),
                })
              }}
            />
          ) : null}
          {data.alignmentPoints.map((point) => (
            <span
              key={point.id}
              title={point.label}
              style={{
                position: 'absolute',
                left: `${(point.overlay.x / MAP_W) * 100}%`,
                top: `${(point.overlay.y / MAP_H) * 100}%`,
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: point.id === activePointId ? 'red' : 'yellow',
                opacity: 0.5,
                border: '1px solid black',
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'none',
              }}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
