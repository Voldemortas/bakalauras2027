import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import {toViewBoxPoint, type Point} from 'src/routes/base/calibration.ts'
import {zoomedSize} from 'src/routes/base/zoomedSize.ts'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {recordPaint, redoPaint, undoPaint} from './paintHistory.ts'
import {paintRegions, visiblePainted} from './paintedRegions.ts'
import {Palette} from './Palette.tsx'
import {RegionSearch} from './RegionSearch.tsx'
import {sortRegions} from './regionSearch.ts'
import {Toolbar, TOOL_NAMES, type PaintTool} from './Toolbar.tsx'
import {
  colorsOf,
  fillOf,
  BaseImage,
  Photo,
  Stripes,
  transformAttribute,
  viewBoxAttribute,
} from './svgHelpers.tsx'
import {useMapDraft} from './useMapDraft.tsx'

type PolygonMode = 'select-polygon' | 'unselect-polygon'

function isPointInPolygon(point: Point, polygon: Point[]) {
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

function centerOf(elements: Element[]): Point {
  const rects = elements.map((element) => element.getBoundingClientRect())
  const left = Math.min(...rects.map((r) => r.left))
  const top = Math.min(...rects.map((r) => r.top))
  const right = Math.max(...rects.map((r) => r.left + r.width))
  const bottom = Math.max(...rects.map((r) => r.top + r.height))
  return {x: (left + right) / 2, y: (top + bottom) / 2}
}

export function PaintingWindow() {
  const {draft, update, base, viewBox, outlines} = useMapDraft()
  const [selectedId, setSelectedId] = useState('')
  const [tool, setTool] = useState<PaintTool>('brush')
  const [mode, setMode] = useState<PolygonMode | null>(null)
  const strokeRef = useRef<object>(undefined)
  const [polygon, setPolygon] = useState<Point[]>([])
  const [hoveredId, setHoveredId] = useState('')
  const [searchedId, setSearchedId] = useState('')
  const [pickedIds, setPickedIds] = useState<string[]>([])
  const [isMultiple, setMultiple] = useState(false)
  const [hiddenIds, setHiddenIds] = useState<string[]>([])
  const [isReplacing, setReplacing] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const {viewportRef, ...zoomControls} = useZoom()
  const {legends, painted, photoUrl, transform} = draft
  const selected = legends.find((v) => v.id === selectedId) ?? legends[0]
  const colors = colorsOf(legends)
  const shown = visiblePainted(painted, hiddenIds)
  const regionIds = [...new Set(outlines.map((outline) => outline.id))]
  const isPolygonMode = mode !== null
  const isActiveHidden = !!selected && hiddenIds.includes(selected.id)
  const isEraseBlocked = isActiveHidden && !isReplacing
  const activeTool = mode
    ? mode === 'select-polygon'
      ? 'brush'
      : 'eraser'
    : tool
  const isToolBlocked = activeTool === 'brush' ? isActiveHidden : isEraseBlocked
  const isBlocked = (valueId: string, on: boolean, replace: boolean) =>
    hiddenIds.includes(valueId) && (on || !replace)
  const outlinedIds = isMultiple ? pickedIds : [searchedId]

  const sortedRegions = useMemo(() => {
    const outlined = new Set(outlines.map((outline) => outline.id))
    return sortRegions(base?.regions.filter(({id}) => outlined.has(id)) ?? [])
  }, [base, outlines])

  useEffect(() => {
    if (!isPolygonMode) return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target
      if (target instanceof HTMLInputElement && target.type === 'search') return
      if (e.key === 'Escape') {
        setPolygon([])
        setMode(null)
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        setPolygon((previous) => previous.slice(0, -1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isPolygonMode])

  useEffect(() => {
    const endStroke = () => {
      strokeRef.current = undefined
    }
    window.addEventListener('pointerup', endStroke)
    window.addEventListener('pointercancel', endStroke)
    return () => {
      window.removeEventListener('pointerup', endStroke)
      window.removeEventListener('pointercancel', endStroke)
    }
  }, [])

  const paint = (
    ids: string[],
    on: boolean,
    valueId = selected?.id,
    replace = isReplacing,
    stroke?: object
  ) => {
    if (!valueId || isBlocked(valueId, on, replace)) return
    update((previous) =>
      recordPaint(
        previous,
        paintRegions(previous.painted, ids, valueId, on, replace, hiddenIds),
        stroke
      )
    )
  }

  const confirmationFor = (
    ids: string[],
    on: boolean,
    valueId: string,
    replace: boolean
  ) => {
    const removesOthers =
      replace && ids.some((id) => shown[id]?.some((value) => value !== valueId))
    if (removesOthers) {
      return `${on ? 'Kitos' : 'Visos'} legendos reikšmės bus pašalintos iš regionų. Tęsti?`
    }
    if (hiddenIds.includes(valueId)) return
    const count = ids.filter((id) => painted[id]?.includes(valueId)).length
    if (count > 0 && count < ids.length) {
      return `Dalis regionų jau pažymėta šia legenda. ${on ? 'Pažymėti' : 'Nužymėti'} visus?`
    }
  }

  const paintMany = (
    ids: string[],
    on: boolean,
    valueId = selected?.id,
    replace = isReplacing
  ) => {
    if (!valueId || isBlocked(valueId, on, replace)) return
    const question = confirmationFor(ids, on, valueId, replace)
    if (question && !window.confirm(question)) return
    paint(ids, on, valueId, replace)
  }

  const toViewBox = (client: Point) =>
    toViewBoxPoint(client, svgRef.current!.getBoundingClientRect(), viewBox!)

  const applyPolygon = () => {
    if (polygon.length >= 3) {
      const inside = regionIds.filter((id) => {
        const paths = svgRef.current!.querySelectorAll(`[data-region="${id}"]`)
        const center = toViewBox(centerOf([...paths]))
        return center !== null && isPointInPolygon(center, polygon)
      })
      paint(inside, mode === 'select-polygon')
    }
    setPolygon([])
    setMode(null)
  }

  const onSvgClick = (event: MouseEvent) => {
    if (!isPolygonMode) return
    const point = toViewBox({x: event.clientX, y: event.clientY})
    if (point) setPolygon((previous) => [...previous, point])
  }

  const startStroke = (event: PointerEvent) => {
    if (isPolygonMode || event.button !== 0) return
    event.preventDefault()
    const target = event.target as Element
    target.releasePointerCapture?.(event.pointerId)
    strokeRef.current = {}
  }

  const applyTool = (regionId: string) =>
    paint(
      [regionId],
      tool === 'brush',
      selected?.id,
      isReplacing,
      strokeRef.current
    )

  const modeButton = (target: PolygonMode, label: string) => {
    const isActive = mode === target
    return (
      <button
        className="button"
        type="button"
        aria-pressed={isActive}
        disabled={
          !isActive &&
          (target === 'select-polygon' ? isActiveHidden : isEraseBlocked)
        }
        onClick={() => {
          if (isActive) return applyPolygon()
          setMode(target)
          setPolygon([])
        }}
      >
        {isActive ? `Baigti: ${label}` : label}
      </button>
    )
  }

  if (!base || !viewBox) return null

  return (
    <section className="map-panel" aria-label="Dažymas">
      <h2 className="heading">Dažymas</h2>
      {!selected ? (
        <p className="map-text">
          Pirmiausia pridėk legendos reikšmes „Pavadinimas ir legenda“ lange.
        </p>
      ) : (
        <>
          <Palette
            tool={activeTool}
            legends={legends}
            painted={painted}
            regionIds={regionIds}
            activeId={selected.id}
            onActivate={setSelectedId}
            hiddenIds={hiddenIds}
            onHiddenChange={setHiddenIds}
            isReplacing={isReplacing}
            onReplacingChange={setReplacing}
          />
          <div className="map-card">
            <div className="map-paint__modes">
              <button
                className="button"
                type="button"
                disabled={isActiveHidden}
                onClick={() => paintMany(regionIds, true)}
              >
                Pažymėti visus
              </button>
              <button
                className="button"
                type="button"
                disabled={isEraseBlocked}
                onClick={() => paintMany(regionIds, false)}
              >
                Nužymėti visus
              </button>
              {modeButton('select-polygon', 'Pažymėti poligonu')}
              {modeButton('unselect-polygon', 'Nužymėti poligonu')}
            </div>
          </div>
        </>
      )}

      <div className="map-paint__workspace">
        <Toolbar
          activeTool={isPolygonMode ? null : tool}
          onSelect={(next) => {
            setTool(next)
            setMode(null)
            setPolygon([])
          }}
          canUndo={draft.past.length > 0}
          canRedo={draft.future.length > 0}
          onUndo={() => update(undoPaint)}
          onRedo={() => update(redoPaint)}
        />
        <div className="map-card">
          <p className="map-text" role="status">
            Įrankis: <strong>{TOOL_NAMES[mode ?? tool]}</strong>
            {isToolBlocked ? ' · Aktyvi reikšmė paslėpta' : null}
          </p>
          <ZoomControls {...zoomControls} />
          <div className="workspace__canvas" ref={viewportRef}>
            <svg
              ref={svgRef}
              className={
                isPolygonMode
                  ? 'map-canvas__svg'
                  : 'map-canvas__svg map-canvas__svg--painting'
              }
              viewBox={viewBoxAttribute(viewBox)}
              style={zoomedSize(zoomControls.zoom)}
              onClick={onSvgClick}
              onPointerDownCapture={startStroke}
            >
              <BaseImage
                url={base.svgUrl}
                viewBox={viewBox}
                transform={transform}
              />
              <Photo url={photoUrl} viewBox={viewBox} opacity={0.35} />
              <Stripes painted={shown} colors={colors} viewBox={viewBox} />
              <g transform={transformAttribute(transform)}>
                {outlines.map((region, index) => {
                  const values = shown[region.id] ?? []
                  const isHovered = !isPolygonMode && hoveredId === region.id
                  const isPreview =
                    isHovered && tool === 'brush' && !isActiveHidden
                  return (
                    <path
                      key={index}
                      data-region={region.id}
                      className={
                        isPolygonMode
                          ? 'map-paint__region'
                          : 'map-paint__region map-paint__region--clickable'
                      }
                      d={region.d}
                      transform={region.transform || undefined}
                      fillRule={region.fillRule}
                      fill={
                        isPreview ? selected?.color : fillOf(values, colors)
                      }
                      fillOpacity={values.length || isPreview ? 0.55 : 0}
                      stroke={isHovered ? '#000' : '#888'}
                      strokeWidth={isHovered ? 3 : 1}
                      vectorEffect="non-scaling-stroke"
                      onMouseEnter={() => setHoveredId(region.id)}
                      onMouseLeave={() => setHoveredId('')}
                      onPointerDown={(event) => {
                        if (!isPolygonMode && event.button === 0) {
                          applyTool(region.id)
                        }
                      }}
                      onPointerEnter={(event) => {
                        if (
                          !isPolygonMode &&
                          strokeRef.current &&
                          event.buttons & 1
                        ) {
                          applyTool(region.id)
                        }
                      }}
                    >
                      <title>{region.name}</title>
                    </path>
                  )
                })}
              </g>
              <g transform={transformAttribute(transform)}>
                {outlines
                  .filter((region) => outlinedIds.includes(region.id))
                  .map((region, index) => (
                    <path
                      key={index}
                      className="map-paint__outline"
                      d={region.d}
                      transform={region.transform || undefined}
                      fill="none"
                      stroke="#000"
                      strokeWidth={4}
                      vectorEffect="non-scaling-stroke"
                      pointerEvents="none"
                    />
                  ))}
              </g>
              {polygon.length ? (
                <polygon
                  points={polygon.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill={selected?.color}
                  fillOpacity={0.2}
                  stroke={selected?.color}
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
            </svg>
          </div>
        </div>
        {selected ? (
          <RegionSearch
            regions={sortedRegions}
            legends={legends}
            painted={painted}
            hiddenIds={hiddenIds}
            selectedId={searchedId}
            onSelect={setSearchedId}
            pickedIds={pickedIds}
            onPick={setPickedIds}
            isMultiple={isMultiple}
            onMultipleChange={setMultiple}
            onToggle={(ids, valueId, on) => paintMany(ids, on, valueId, false)}
          />
        ) : null}
      </div>
    </section>
  )
}
