import {useEffect, useMemo, useRef, useState, type PointerEvent} from 'react'
import {projectToViewBox, type Point} from 'src/routes/base/calibration.ts'
import {zoomedFill} from 'src/routes/base/zoomedSize.ts'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {recordPaint, redoPaint, undoPaint} from './paintHistory.ts'
import {paintRegions, visiblePainted} from './paintedRegions.ts'
import {Palette} from './Palette.tsx'
import {PhotoSlider} from './PhotoSlider.tsx'
import {regionNeighbours, sameValuesArea} from './regionNeighbours.ts'
import {RegionSearch} from './RegionSearch.tsx'
import {sortRegions} from './regionSearch.ts'
import {selectionBorders} from './selectionBorders.ts'
import {centerOf, isPointInPolygon} from './selectionLoop.ts'
import {Tool} from './tool.ts'
import {Toolbar, TOOL_NAMES} from './Toolbar.tsx'
import {
  colorsOf,
  fillOf,
  generatedOpacity,
  BaseImage,
  Photo,
  RegionGlow,
  Stripes,
  transformAttribute,
  viewBoxAttribute,
} from './svgHelpers.tsx'
import {CLOSING_DISTANCE_PX, useLoopDrawing} from './useLoopDrawing.ts'
import {useMapDraft} from './useMapDraft.tsx'

export function PaintingWindow() {
  const {draft, update, base, viewBox, outlines} = useMapDraft()
  const [selectedId, setSelectedId] = useState('')
  const [tool, setTool] = useState<Tool>(Tool.Pan)
  const strokeRef = useRef<object>(undefined)
  const [selection, setSelection] = useState<{ids: string[]} | null>(null)
  const [hoveredId, setHoveredId] = useState('')
  const [searchedId, setSearchedId] = useState('')
  const [pickedIds, setPickedIds] = useState<string[]>([])
  const [isMultiple, setMultiple] = useState(false)
  const [hiddenIds, setHiddenIds] = useState<string[]>([])
  const [isReplacing, setReplacing] = useState(false)
  const [photoValue, setPhotoValue] = useState(50)
  const svgRef = useRef<SVGSVGElement>(null)
  const removedRef = useRef<string[]>([])
  const loopSearchedRef = useRef('')
  const isPanTool = tool === Tool.Pan
  const {viewportRef, ...zoomControls} = useZoom({canPan: isPanTool})
  const {legends, painted, photoUrl, transform} = draft
  const selected = legends.find((v) => v.id === selectedId) ?? legends[0]
  const colors = colorsOf(legends)
  const shown = visiblePainted(painted, hiddenIds)
  const shownValue = photoUrl ? photoValue : 0
  const regionIds = [...new Set(outlines.map((outline) => outline.id))]
  const isLoopTool = tool === Tool.Lasso || tool === Tool.Polygon
  const isSelectTool = isLoopTool || tool === Tool.Wand
  const paintTool = tool === Tool.Eraser ? Tool.Eraser : Tool.Brush
  const isActiveHidden = !!selected && hiddenIds.includes(selected.id)
  const isEraseBlocked = isActiveHidden && !isReplacing
  const isPaintTool = tool === Tool.Brush || tool === Tool.Eraser
  const isToolBlocked =
    isPaintTool && (tool === Tool.Brush ? isActiveHidden : isEraseBlocked)
  const isBlocked = (valueId: string, on: boolean, replace: boolean) =>
    hiddenIds.includes(valueId) && (on || !replace)
  const outlinedIds = [
    ...(isMultiple ? pickedIds : [searchedId]),
    ...(selection?.ids ?? []),
  ]

  const outlinedKey = outlinedIds.join(' ')
  const borders = useMemo(
    () => selectionBorders(outlines, outlinedKey.split(' ')),
    [outlines, outlinedKey]
  )

  const sortedRegions = useMemo(() => {
    const outlined = new Set(outlines.map((outline) => outline.id))
    return sortRegions(base?.regions.filter(({id}) => outlined.has(id)) ?? [])
  }, [base, outlines])

  const neighboursOf = useMemo(() => {
    let found: ReturnType<typeof regionNeighbours> | undefined
    return () => (found ??= regionNeighbours(outlines))
  }, [outlines])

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

  const applySelection = (ids: string[]) => {
    setSelection({ids})
    setPickedIds(ids)
    if (ids.length === 1) {
      loopSearchedRef.current = ids[0]!
      setSearchedId(ids[0]!)
    }
    if (ids.length) setMultiple(ids.length > 1)
  }

  const select = (loop: Point[]) => {
    const svg = svgRef.current!
    const rect = svg.getBoundingClientRect()
    const ids = regionIds.filter((id) => {
      if (removedRef.current.includes(id)) return false
      const paths = svg.querySelectorAll(`[data-region="${id}"]`)
      const center = projectToViewBox(centerOf([...paths]), rect, viewBox!)
      return center !== null && isPointInPolygon(center, loop)
    })
    applySelection(ids)
  }

  const drawing = useLoopDrawing(
    svgRef,
    viewBox,
    () => {
      removedRef.current = []
    },
    select
  )

  const pick = (ids: string[]) => {
    setPickedIds(ids)
    if (!selection) return
    const removed = pickedIds.filter((id) => !ids.includes(id))
    if (!removed.length) return
    removedRef.current.push(...removed)
    const kept = selection.ids.filter((id) => !removed.includes(id))
    setSelection(kept.length ? {...selection, ids: kept} : null)
  }

  const clearSelection = () => {
    drawing.cancel()
    if (!selection) return
    setSelection(null)
    setPickedIds([])
    if (searchedId === loopSearchedRef.current) setSearchedId('')
  }

  const startStroke = (event: PointerEvent) => {
    if (event.button !== 0 || isPanTool) return
    event.preventDefault()
    if (tool === Tool.Lasso) return drawing.startDrag(event)
    if (isSelectTool) return
    const target = event.target as Element
    target.releasePointerCapture?.(event.pointerId)
    strokeRef.current = {}
  }

  const isPaintable = (regionId: string) =>
    isPaintTool && (!selection || selection.ids.includes(regionId))

  const isClickable = (regionId: string) =>
    tool === Tool.Wand || isPaintable(regionId)

  const applyTool = (regionId: string) => {
    if (tool === Tool.Wand) {
      removedRef.current = []
      setSearchedId('')
      return applySelection(sameValuesArea(regionId, neighboursOf(), shown))
    }
    if (!isPaintable(regionId)) return
    paint(
      [regionId],
      tool === Tool.Brush,
      selected?.id,
      isReplacing,
      strokeRef.current
    )
  }

  const Outline = tool === Tool.Polygon ? 'polygon' : 'polyline'

  const loopPoints = (points: Point[]) =>
    points.map(({x, y}) => `${x},${y}`).join(' ')

  if (!base || !viewBox) return null

  return (
    <section className="map-panel map-paint" aria-label="Dažymas">
      <div className="map-paint__workspace">
        <Toolbar
          activeTool={tool}
          onSelect={(next) => {
            setTool(next)
            drawing.cancel()
          }}
          canUndo={draft.past.length > 0}
          canRedo={draft.future.length > 0}
          onUndo={() => update(undoPaint)}
          onRedo={() => update(redoPaint)}
        />
        <div className="map-card">
          <div className="map-paint__bar">
            <p className="map-text" role="status">
              Įrankis: <strong>{TOOL_NAMES[tool]}</strong>
              {selection && isPaintTool
                ? ` · Veikia tik kilpos viduje (${selection.ids.length} reg.)`
                : null}
              {isToolBlocked ? ' · Aktyvi reikšmė paslėpta' : null}
            </p>
            {selection || drawing.points.length ? (
              <button className="button" type="button" onClick={clearSelection}>
                × Išvalyti žymėjimą
              </button>
            ) : null}
            {photoUrl ? (
              <PhotoSlider value={photoValue} onChange={setPhotoValue} />
            ) : null}
            <ZoomControls {...zoomControls} />
          </div>
          <div className="workspace__canvas zoom__viewport" ref={viewportRef}>
            <svg
              ref={svgRef}
              className={
                isLoopTool
                  ? 'map-canvas__svg map-canvas__svg--painting map-canvas__svg--marking'
                  : 'map-canvas__svg map-canvas__svg--painting'
              }
              viewBox={viewBoxAttribute(viewBox)}
              style={zoomedFill(zoomControls.zoom)}
              onClick={
                tool === Tool.Polygon
                  ? (event) => drawing.addPoint(event)
                  : undefined
              }
              onDoubleClick={tool === Tool.Polygon ? drawing.close : undefined}
              onPointerDownCapture={startStroke}
            >
              <Photo
                url={shownValue ? photoUrl : ''}
                viewBox={viewBox}
                opacity={shownValue / 100}
              />
              <g
                className="map-canvas__generated"
                opacity={generatedOpacity(shownValue)}
              >
                <Stripes painted={shown} colors={colors} viewBox={viewBox} />
                <g transform={transformAttribute(transform)}>
                  {outlines.map((region, index) => {
                    const values = shown[region.id] ?? []
                    const isHovered =
                      hoveredId === region.id && isClickable(region.id)
                    const isPreview =
                      isHovered && tool === Tool.Brush && !isActiveHidden
                    return (
                      <path
                        key={index}
                        data-region={region.id}
                        className={
                          isClickable(region.id)
                            ? 'map-paint__region map-paint__region--clickable'
                            : 'map-paint__region'
                        }
                        d={region.d}
                        transform={region.transform || undefined}
                        fillRule={region.fillRule}
                        fill={
                          isPreview ? selected?.color : fillOf(values, colors)
                        }
                        fillOpacity={values.length || isPreview ? 1 : 0}
                        stroke={isHovered ? '#000' : '#888'}
                        strokeWidth={isHovered ? 3 : 1}
                        vectorEffect="non-scaling-stroke"
                        onMouseEnter={() => setHoveredId(region.id)}
                        onMouseLeave={() => setHoveredId('')}
                        onPointerDown={(event) => {
                          if (event.button === 0) {
                            applyTool(region.id)
                          }
                        }}
                        onPointerEnter={(event) => {
                          if (strokeRef.current && event.buttons & 1) {
                            applyTool(region.id)
                          }
                        }}
                      >
                        <title>{region.name}</title>
                      </path>
                    )
                  })}
                </g>
                <g pointerEvents="none">
                  <BaseImage
                    url={base.svgUrl}
                    viewBox={viewBox}
                    transform={transform}
                  />
                </g>
              </g>
              <RegionGlow
                regions={outlines.filter(({id}) => outlinedIds.includes(id))}
                transform={transform}
              />
              <g transform={transformAttribute(transform)}>
                {borders.map((region, index) => (
                  <path
                    key={index}
                    className="map-paint__outline"
                    d={region.d}
                    transform={region.transform || undefined}
                    fill="none"
                    stroke="#000"
                    strokeWidth={2}
                    strokeOpacity={0.6}
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                ))}
              </g>
              {drawing.points.length ? (
                <>
                  <Outline
                    className="map-paint__loop"
                    points={loopPoints(drawing.points)}
                    fill="none"
                    stroke="#000"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                  {tool === Tool.Polygon
                    ? [
                        {color: '#000', width: CLOSING_DISTANCE_PX * 2},
                        {color: '#fff', width: CLOSING_DISTANCE_PX * 2 - 4},
                      ].map(({color, width}) => (
                        <path
                          key={color}
                          className="map-paint__start"
                          d={`M${loopPoints([drawing.points[0]!])}h0`}
                          stroke={color}
                          strokeWidth={width}
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                          pointerEvents="none"
                        />
                      ))
                    : null}
                </>
              ) : null}
            </svg>
          </div>
        </div>
        <div className="map-paint__side">
          {!selected ? (
            <p className="map-text">
              Pirmiausia pridėk legendos reikšmes „Legenda“ lange.
            </p>
          ) : (
            <Palette
              tool={paintTool}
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
          )}
          {selected ? (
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
            </div>
          ) : null}
          {selected ? (
            <RegionSearch
              regions={sortedRegions}
              legends={legends}
              painted={painted}
              hiddenIds={hiddenIds}
              selectedId={searchedId}
              onSelect={setSearchedId}
              pickedIds={pickedIds}
              onPick={pick}
              loopRegions={
                selection
                  ? sortedRegions.filter(({id}) => selection.ids.includes(id))
                  : undefined
              }
              isMultiple={isMultiple}
              onMultipleChange={setMultiple}
              onToggle={(ids, valueId, on) =>
                paintMany(ids, on, valueId, false)
              }
            />
          ) : null}
        </div>
      </div>
    </section>
  )
}
