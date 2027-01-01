import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react'
import {viewBoxScale} from 'src/routes/base/calibration.ts'

const MIN_ZOOM = 0.2
const MAX_ZOOM = 10
const ZOOM_STEP = 0.2
const DEFAULT_ZOOM = 1
const WHEEL_SENSITIVITY = 0.0015
const LINE_HEIGHT_PX = 16
const DRAG_THRESHOLD_PX = 4
const KEPT_VISIBLE_PX = 48
const PRIMARY_BUTTON = 0
const MIDDLE_BUTTON = 1

type Point = {x: number; y: number}
type Anchor = Point & {atX: number; atY: number}

const limit = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))

const clamp = (zoom: number) => limit(Math.round(zoom * 10) / 10)

const mapOf = (viewport: HTMLElement) =>
  viewport.querySelector<HTMLElement | SVGSVGElement>('[data-map]') ??
  viewport.querySelector<HTMLElement | SVGSVGElement>('svg, img')

function place(viewport: HTMLElement, {x, y}: Point) {
  const map = mapOf(viewport)
  if (map) map.style.translate = x || y ? `${x}px ${y}px` : ''
}

function naturalSize(map: Element) {
  if (map instanceof HTMLImageElement) {
    return {width: map.naturalWidth, height: map.naturalHeight}
  }
  const [x = 0, y = 0, width = 0, height = 0] =
    map.getAttribute('viewBox')?.split(' ').map(Number) ?? []
  return {x, y, width, height}
}

function drawnRect(map: Element) {
  const box = map.getBoundingClientRect()
  const size = naturalSize(map)
  if (!size.width || !size.height) return box
  const scale = viewBoxScale(box, {x: 0, y: 0, ...size})
  const width = size.width * scale
  const height = size.height * scale
  return {
    left: box.left + (box.width - width) / 2,
    top: box.top + (box.height - height) / 2,
    width,
    height,
  }
}

function backIntoView(start: number, size: number, from: number, span: number) {
  const kept = Math.min(KEPT_VISIBLE_PX, size)
  return (
    Math.max(0, from + kept - (start + size)) +
    Math.min(0, from + span - kept - start)
  )
}

function move(viewport: HTMLElement, offset: Point, by: Point) {
  offset.x += by.x
  offset.y += by.y
  place(viewport, offset)
  const element = mapOf(viewport)
  const map = element && drawnRect(element)
  if (!map?.width) return
  const frame = viewport.getBoundingClientRect()
  offset.x += backIntoView(map.left, map.width, frame.left, frame.width)
  offset.y += backIntoView(map.top, map.height, frame.top, frame.height)
  place(viewport, offset)
}

function lockFrame(viewport: HTMLElement, height: number) {
  const value = height ? `${height}px` : ''
  viewport.style.minHeight = value
  viewport.style.maxHeight = value
}

function anchorAt(viewport: HTMLElement, {x, y}: Point): Anchor | null {
  const map = mapOf(viewport)
  if (!map) return null
  if (!viewport.style.maxHeight) lockFrame(viewport, viewport.offsetHeight)
  const {left, top, width, height} = map.getBoundingClientRect()
  return {
    x,
    y,
    atX: width ? (x - left) / width : 0,
    atY: height ? (y - top) / height : 0,
  }
}

function observedRef(onChange: (element: HTMLDivElement | null) => void) {
  let element: HTMLDivElement | null = null
  return {
    get current() {
      return element
    },
    set current(next) {
      element = next
      onChange(next)
    },
  }
}

export function useZoom({
  canPan = true,
  source,
}: {canPan?: boolean; source?: string} = {}) {
  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const zoomRef = useRef(DEFAULT_ZOOM)
  const [isMeasuring, setMeasuring] = useState(false)
  const sourceRef = useRef(source)
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null)
  const [viewportRef] = useState(() => observedRef(setViewport))
  const offsetRef = useRef<Point>({x: 0, y: 0})
  const anchorRef = useRef<Anchor>(null)

  const startOver = useCallback(() => {
    offsetRef.current = {x: 0, y: 0}
    anchorRef.current = null
    zoomRef.current = DEFAULT_ZOOM
    const viewport = viewportRef.current
    if (viewport) {
      lockFrame(viewport, 0)
      place(viewport, offsetRef.current)
    }
    setZoom(DEFAULT_ZOOM)
  }, [viewportRef])

  const zoomTo = useCallback(
    (next: number, at: (viewport: HTMLElement) => Point) => {
      if (next === zoomRef.current) return
      zoomRef.current = next
      const viewport = viewportRef.current
      if (viewport) anchorRef.current = anchorAt(viewport, at(viewport))
      setZoom(next)
    },
    [viewportRef]
  )

  useLayoutEffect(() => {
    if (sourceRef.current === source) return
    sourceRef.current = source
    startOver()
  }, [source, startOver])

  useLayoutEffect(() => {
    if (!isMeasuring) return
    const viewport = viewportRef.current
    if (viewport) lockFrame(viewport, viewport.offsetHeight)
    setMeasuring(false)
  }, [isMeasuring, viewportRef])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const anchor = anchorRef.current
    anchorRef.current = null
    const map = mapOf(viewport)?.getBoundingClientRect()
    if (isMeasuring) return place(viewport, offsetRef.current)
    if (!anchor || !map) return move(viewport, offsetRef.current, {x: 0, y: 0})
    move(viewport, offsetRef.current, {
      x: anchor.x - (map.left + anchor.atX * map.width),
      y: anchor.y - (map.top + anchor.atY * map.height),
    })
  })

  useEffect(() => {
    if (!viewport) return
    const onWheel = (event: WheelEvent) => {
      if (!mapOf(viewport) || !event.deltaY) return
      event.preventDefault()
      const delta =
        event.deltaMode === WheelEvent.DOM_DELTA_PIXEL
          ? event.deltaY
          : event.deltaY * LINE_HEIGHT_PX
      const next = limit(zoomRef.current * Math.exp(-delta * WHEEL_SENSITIVITY))
      zoomTo(next, () => ({x: event.clientX, y: event.clientY}))
    }
    viewport.addEventListener('wheel', onWheel, {passive: false})
    return () => viewport.removeEventListener('wheel', onWheel)
  }, [viewport, zoomTo])

  useEffect(() => {
    if (!viewport) return
    const onResize = () => {
      if (viewport.style.maxHeight) {
        lockFrame(viewport, 0)
        setMeasuring(zoomRef.current !== DEFAULT_ZOOM)
      }
      move(viewport, offsetRef.current, {x: 0, y: 0})
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [viewport])

  useEffect(() => {
    if (!viewport) return
    let last: Point | null = null
    let isDragged = false

    const onDown = (event: PointerEvent) => {
      isDragged = false
      const isPanButton =
        event.button === MIDDLE_BUTTON ||
        (canPan && event.button === PRIMARY_BUTTON)
      if (!isPanButton) return
      event.preventDefault()
      last = {x: event.clientX, y: event.clientY}
    }
    const onMove = (event: PointerEvent) => {
      if (!last) return
      const by = {x: event.clientX - last.x, y: event.clientY - last.y}
      if (!isDragged && Math.hypot(by.x, by.y) < DRAG_THRESHOLD_PX) return
      isDragged = true
      viewport.dataset.pan = 'dragging'
      move(viewport, offsetRef.current, by)
      last = {x: event.clientX, y: event.clientY}
    }
    const rest = () => {
      if (canPan) viewport.dataset.pan = 'ready'
      else delete viewport.dataset.pan
    }
    const onEnd = () => {
      last = null
      rest()
    }
    const onClick = (event: MouseEvent) => {
      if (isDragged) event.stopPropagation()
      isDragged = false
    }

    rest()
    viewport.addEventListener('pointerdown', onDown)
    viewport.addEventListener('click', onClick, true)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
    return () => {
      delete viewport.dataset.pan
      viewport.removeEventListener('pointerdown', onDown)
      viewport.removeEventListener('click', onClick, true)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
    }
  }, [viewport, canPan])

  const step = (next: (zoom: number) => number) =>
    zoomTo(next(zoomRef.current), (viewport) => {
      const {left, top, width, height} = viewport.getBoundingClientRect()
      return {x: left + width / 2, y: top + height / 2}
    })

  return {
    zoom: isMeasuring ? DEFAULT_ZOOM : zoom,
    viewportRef,
    canZoomIn: zoom < MAX_ZOOM,
    canZoomOut: zoom > MIN_ZOOM,
    zoomIn: () => step((z) => clamp(z + ZOOM_STEP)),
    zoomOut: () => step((z) => clamp(z - ZOOM_STEP)),
    resetZoom: startOver,
  }
}
