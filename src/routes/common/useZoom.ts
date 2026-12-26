import {useLayoutEffect, useRef, useState} from 'react'

const MIN_ZOOM = 0.2
const MAX_ZOOM = 10
const ZOOM_STEP = 0.2
const DEFAULT_ZOOM = 1

const clamp = (zoom: number) =>
  Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(zoom * 10) / 10))

export function useZoom() {
  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const viewportRef = useRef<HTMLDivElement>(null)
  const previousZoom = useRef(zoom)

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const ratio = zoom / previousZoom.current
    previousZoom.current = zoom
    if (!viewport || ratio === 1) return
    const {scrollLeft, scrollTop, clientWidth, clientHeight} = viewport
    viewport.scrollLeft =
      (scrollLeft + clientWidth / 2) * ratio - clientWidth / 2
    viewport.scrollTop =
      (scrollTop + clientHeight / 2) * ratio - clientHeight / 2
  }, [zoom])

  return {
    zoom,
    viewportRef,
    canZoomIn: zoom < MAX_ZOOM,
    canZoomOut: zoom > MIN_ZOOM,
    zoomIn: () => setZoom((z) => clamp(z + ZOOM_STEP)),
    zoomOut: () => setZoom((z) => clamp(z - ZOOM_STEP)),
    resetZoom: () => setZoom(DEFAULT_ZOOM),
  }
}
