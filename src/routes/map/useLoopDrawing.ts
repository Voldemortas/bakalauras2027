import {useEffect, useRef, useState, type RefObject} from 'react'
import {
  projectToViewBox,
  viewBoxScale,
  type Point,
} from 'src/routes/base/calibration.ts'
import type {ViewBox} from 'src/routes/base/parseBaseSvg.ts'

export type LoopTool = 'lasso' | 'polygon'

const MIN_LOOP_POINTS = 3
export const CLOSING_DISTANCE_PX = 8

type ClientEvent = {clientX: number; clientY: number}

function extentOf(points: Point[]) {
  const xs = points.map(({x}) => x)
  const ys = points.map(({y}) => y)
  return Math.hypot(
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys)
  )
}

export function useLoopDrawing(
  svgRef: RefObject<SVGSVGElement | null>,
  viewBox: ViewBox | null,
  onStart: () => void,
  onLoop: (points: Point[]) => void
) {
  const [points, setPoints] = useState<Point[]>([])
  const pointsRef = useRef(points)
  const isDragging = useRef(false)

  const draw = (next: Point[]) => {
    pointsRef.current = next
    setPoints(next)
  }

  const pointOf = ({clientX, clientY}: ClientEvent) =>
    projectToViewBox(
      {x: clientX, y: clientY},
      svgRef.current!.getBoundingClientRect(),
      viewBox!
    )

  const closingDistance = () => {
    const rect = svgRef.current?.getBoundingClientRect()
    const scale = rect && viewBox ? viewBoxScale(rect, viewBox) : 0
    return scale > 0 ? CLOSING_DISTANCE_PX / scale : 0
  }

  const close = () => {
    if (pointsRef.current.length >= MIN_LOOP_POINTS) draw([])
  }

  const cancel = () => {
    isDragging.current = false
    draw([])
  }

  const startDrag = (event: ClientEvent) => {
    const point = pointOf(event)
    if (!point) return
    isDragging.current = true
    onStart()
    draw([point])
  }

  const addPoint = (event: ClientEvent & {detail: number}) => {
    const point = pointOf(event)
    if (!point || event.detail > 1) return
    const [first] = pointsRef.current
    const isOnFirst =
      pointsRef.current.length >= MIN_LOOP_POINTS &&
      Math.hypot(point.x - first!.x, point.y - first!.y) <= closingDistance()
    if (isOnFirst) return close()
    if (!first) onStart()
    const next = [...pointsRef.current, point]
    draw(next)
    if (next.length >= MIN_LOOP_POINTS) onLoop(next)
  }

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!isDragging.current) return
      const point = pointOf(event)
      if (point) draw([...pointsRef.current, point])
    }
    const release = () => {
      if (!isDragging.current) return
      isDragging.current = false
      const loop = pointsRef.current
      draw([])
      if (
        loop.length >= MIN_LOOP_POINTS &&
        extentOf(loop) > closingDistance()
      ) {
        onLoop(loop)
      }
    }
    const abort = () => {
      if (isDragging.current) cancel()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', abort)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', abort)
    }
  })

  return {points, startDrag, addPoint, close, cancel}
}
