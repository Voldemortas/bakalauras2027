import {useEffect, useMemo, useState} from 'react'
import {useUpload} from './useUpload.tsx'

type MapPoint = {id: string; x: number; y: number; name: string}
type RegionPath = {pointId: string; d: string}
type DrawMode =
  'select-one' | 'unselect-one' | 'select-polygon' | 'unselect-polygon'

const MAP_W = 3904
const MAP_H = 2888
const MAP_VIEWBOX = `0 0 ${MAP_W} ${MAP_H}`

function parseMapPaths(svg: string): RegionPath[] {
  const paths: RegionPath[] = []
  const re = /<path\s+id="(r_[^"]+)"\s+d="([^"]+)"/g
  for (const match of svg.matchAll(re)) {
    const regionId = match[1]!
    const d = match[2]!
    paths.push({pointId: regionId.replace(/^r_/, 'kp_'), d})
  }
  return paths
}

function isPointInPolygon(
  point: {x: number; y: number},
  polygon: {x: number; y: number}[]
) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i]!.x
    const yi = polygon[i]!.y
    const xj = polygon[j]!.x
    const yj = polygon[j]!.y
    const intersects =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + Number.EPSILON) + xi
    if (intersects) inside = !inside
  }
  return inside
}

export function PaintingWindow() {
  const {data, setData} = useUpload()
  const [points, setPoints] = useState<MapPoint[]>([])
  const [regions, setRegions] = useState<RegionPath[]>([])
  const [selectedLegendValueId, setSelectedLegendValueId] = useState('')
  const [error, setError] = useState('')
  const [mode, setMode] = useState<DrawMode | null>(null)
  const [polygonPoints, setPolygonPoints] = useState<{x: number; y: number}[]>(
    []
  )
  const [hoveredPointId, setHoveredPointId] = useState<string | null>(null)

  const legendValues = data.legendSets.flatMap((set) => set.values)

  useEffect(() => {
    if (!selectedLegendValueId && legendValues[0]) {
      setSelectedLegendValueId(legendValues[0].id)
    } else if (
      selectedLegendValueId &&
      !legendValues.some((v) => v.id === selectedLegendValueId)
    ) {
      setSelectedLegendValueId(legendValues[0]?.id ?? '')
    }
  }, [legendValues, selectedLegendValueId])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetch('/assets/points.json').then((r) => {
        if (!r.ok) throw new Error('points')
        return r.json() as Promise<MapPoint[]>
      }),
      fetch('/assets/map.svg').then((r) => {
        if (!r.ok) throw new Error('map')
        return r.text()
      }),
    ])
      .then(([pts, svg]) => {
        if (cancelled) return
        setPoints(pts)
        setRegions(parseMapPaths(svg))
      })
      .catch(() => {
        if (!cancelled) setError('Nepavyko užkrauti žemėlapio duomenų.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (mode !== 'select-polygon' && mode !== 'unselect-polygon') return
      if (e.key === 'Escape') {
        setPolygonPoints([])
        setMode(null)
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        setPolygonPoints((prev) => prev.slice(0, -1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode])

  const selectedValue = legendValues.find((v) => v.id === selectedLegendValueId)
  const colorByValueId = useMemo(
    () => new Map(legendValues.map((v) => [v.id, v.color])),
    [legendValues]
  )

  const stripeCombos = useMemo(() => {
    const combos = new Map<string, string[]>()
    for (const values of Object.values(data.paintedPoints)) {
      if (values.length > 1) combos.set(values.join('-'), values)
    }
    return [...combos.entries()]
  }, [data.paintedPoints])

  const setPointValues = (pointId: string, values: string[]) => {
    const paintedPoints = {...data.paintedPoints}
    if (values.length === 0) delete paintedPoints[pointId]
    else paintedPoints[pointId] = values
    setData({...data, paintedPoints})
  }

  const addValueToPoint = (pointId: string) => {
    if (!selectedLegendValueId) return
    const current = data.paintedPoints[pointId] ?? []
    if (current.includes(selectedLegendValueId)) return
    setPointValues(pointId, [...current, selectedLegendValueId])
  }

  const removeValueFromPoint = (pointId: string) => {
    if (!selectedLegendValueId) return
    const current = data.paintedPoints[pointId] ?? []
    if (!current.includes(selectedLegendValueId)) return
    setPointValues(
      pointId,
      current.filter((id) => id !== selectedLegendValueId)
    )
  }

  const setAll = (on: boolean) => {
    if (!selectedLegendValueId) return
    const selectedCount = points.filter((point) =>
      (data.paintedPoints[point.id] ?? []).includes(selectedLegendValueId)
    ).length
    const someSelected = selectedCount > 0 && selectedCount < points.length
    if (someSelected) {
      const ok = window.confirm(
        on
          ? 'Dalis taškų jau pažymėta šia legenda. Pažymėti visus?'
          : 'Dalis taškų jau pažymėta šia legenda. Nužymėti visus?'
      )
      if (!ok) return
    }
    const next: Record<string, string[]> = {...data.paintedPoints}
    for (const point of points) {
      const current = next[point.id] ?? []
      const has = current.includes(selectedLegendValueId)
      if (on && !has) next[point.id] = [...current, selectedLegendValueId]
      if (!on && has) {
        const filtered = current.filter((id) => id !== selectedLegendValueId)
        if (filtered.length === 0) delete next[point.id]
        else next[point.id] = filtered
      }
    }
    setData({...data, paintedPoints: next})
  }

  const applyPolygon = () => {
    if (!selectedLegendValueId || polygonPoints.length < 3) {
      setPolygonPoints([])
      setMode(null)
      return
    }
    const inside = points.filter((p) => isPointInPolygon(p, polygonPoints))
    const next: Record<string, string[]> = {...data.paintedPoints}
    for (const point of inside) {
      const current = next[point.id] ?? []
      const has = current.includes(selectedLegendValueId)
      if (mode === 'select-polygon' && !has)
        next[point.id] = [...current, selectedLegendValueId]
      if (mode === 'unselect-polygon' && has) {
        const filtered = current.filter((id) => id !== selectedLegendValueId)
        if (filtered.length === 0) delete next[point.id]
        else next[point.id] = filtered
      }
    }
    setData({...data, paintedPoints: next})
    setPolygonPoints([])
    setMode(null)
  }

  const onRegionClick = (pointId: string) => {
    if (mode === 'select-one') addValueToPoint(pointId)
    if (mode === 'unselect-one') removeValueFromPoint(pointId)
  }

  const onSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (mode !== 'select-polygon' && mode !== 'unselect-polygon') return
    const svg = e.currentTarget
    const ctm = svg.getScreenCTM?.()
    if (ctm && typeof svg.createSVGPoint === 'function') {
      const pt = svg.createSVGPoint()
      if (typeof pt.matrixTransform === 'function') {
        pt.x = e.clientX
        pt.y = e.clientY
        const p = pt.matrixTransform(ctm.inverse())
        setPolygonPoints((prev) => [...prev, {x: p.x, y: p.y}])
        return
      }
    }
    const rect = svg.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * MAP_W
    const y = ((e.clientY - rect.top) / rect.height) * MAP_H
    setPolygonPoints((prev) => [...prev, {x, y}])
  }

  const modeLabel = (m: DrawMode, label: string) => {
    const active = mode === m
    return (
      <button
        type="button"
        onClick={() => {
          if (!active) {
            setMode(m)
            setPolygonPoints([])
            return
          }
          if (m === 'select-polygon' || m === 'unselect-polygon') {
            applyPolygon()
            return
          }
          setMode(null)
        }}
      >
        {active ? `Baigti: ${label}` : label}
      </button>
    )
  }

  return (
    <section aria-label="Dažymas">
      <h2>Dažymas</h2>
      {error ? <p role="alert">{error}</p> : null}
      {legendValues.length === 0 ? (
        <p>
          Pirmiausia pridėk legendos reikšmes „Pavadinimas ir legenda“ lange.
        </p>
      ) : (
        <>
          <label>
            Legenda
            <select
              value={selectedLegendValueId}
              onChange={(e) => setSelectedLegendValueId(e.target.value)}
            >
              {legendValues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label || v.id}
                </option>
              ))}
            </select>
          </label>
          <div>
            <button type="button" onClick={() => setAll(true)}>
              Pažymėti visus
            </button>
            <button type="button" onClick={() => setAll(false)}>
              Nužymėti visus
            </button>
            {modeLabel('select-one', 'Pažymėti vieną')}
            {modeLabel('unselect-one', 'Nužymėti vieną')}
            {modeLabel('select-polygon', 'Pažymėti poligonu')}
            {modeLabel('unselect-polygon', 'Nužymėti poligonu')}
          </div>
        </>
      )}

      <div style={{position: 'relative', width: '100%'}}>
        {data.imageUrl ? (
          <img
            src={data.imageUrl}
            alt="Originalus žemėlapis"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'fill',
              opacity: 0.35,
              pointerEvents: 'none',
            }}
          />
        ) : null}
        <svg
          viewBox={MAP_VIEWBOX}
          style={{
            position: 'relative',
            width: '100%',
            height: 'auto',
            border: '1px solid #ccc',
            transformOrigin: '0 0',
            transform: `translate(${(data.transform.xOffset / MAP_W) * 100}%, ${(data.transform.yOffset / MAP_H) * 100}%) rotate(${data.transform.rotation}deg) scale(${data.transform.scaleX}, ${data.transform.scaleY})`,
          }}
          onClick={onSvgClick}
        >
          <defs>
            {stripeCombos.map(([id, values]) => (
              <pattern
                key={id}
                id={`stripe-${id}`}
                patternUnits="userSpaceOnUse"
                width={20}
                height={20}
                patternTransform="rotate(45)"
              >
                {values.map((v, i) => (
                  <rect
                    key={`${id}-${v}-${i}`}
                    x={0}
                    y={(i * 20) / values.length}
                    width={20}
                    height={20 / values.length}
                    fill={colorByValueId.get(v) ?? '#ccc'}
                  />
                ))}
              </pattern>
            ))}
          </defs>
          {regions.map((region) => {
            const values = data.paintedPoints[region.pointId] ?? []
            const fill =
              values.length === 0
                ? 'transparent'
                : values.length === 1
                  ? (colorByValueId.get(values[0]!) ?? '#ccc')
                  : `url(#stripe-${values.join('-')})`
            const isSingleMode =
              mode === 'select-one' || mode === 'unselect-one'
            const hovered = isSingleMode && hoveredPointId === region.pointId
            return (
              <path
                key={region.pointId}
                d={region.d}
                fill={hovered ? (selectedValue?.color ?? '#ff0') : fill}
                fillOpacity={values.length > 0 || hovered ? 0.55 : 0}
                stroke={hovered ? '#000' : '#888'}
                strokeWidth={hovered ? 3 : 1}
                style={{
                  cursor: isSingleMode ? 'pointer' : undefined,
                  pointerEvents: 'all',
                }}
                onMouseOver={() => setHoveredPointId(region.pointId)}
                onMouseOut={() => setHoveredPointId(null)}
                onClick={(e) => {
                  if (mode === 'select-polygon' || mode === 'unselect-polygon')
                    return
                  e.stopPropagation()
                  onRegionClick(region.pointId)
                }}
              >
                <title>{region.pointId}</title>
              </path>
            )
          })}
          {points.map((point) => (
            <circle
              key={point.id}
              cx={point.x}
              cy={point.y}
              r={3}
              fill="#222"
            />
          ))}
          {polygonPoints.length > 0 ? (
            <polygon
              points={polygonPoints.map((p) => `${p.x},${p.y}`).join(' ')}
              fill={selectedValue?.color ?? '#ff0'}
              fillOpacity={0.2}
              stroke={selectedValue?.color ?? '#ff0'}
              strokeWidth={2}
            />
          ) : null}
        </svg>
      </div>
      {selectedValue ? (
        <p>
          Aktyvi reikšmė: <span>{selectedValue.label || selectedValue.id}</span>
        </p>
      ) : null}
    </section>
  )
}
