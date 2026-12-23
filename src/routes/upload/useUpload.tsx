import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

export type UploadWindow =
  'upload-adjust' | 'name-legend' | 'painting' | 'preview'

// TODO [feat-005]: add "Generating" window (planned).

export type LegendPoint = {
  x: number
  y: number
}

export type LegendValue = {
  id: string
  label: string
  color: string
}

export type LegendSet = {
  name: string
  points?: LegendPoint[]
  values: LegendValue[]
}

export type AlignmentPoint = {
  id: string
  label: string
  base: {x: number; y: number}
  overlay: {x: number; y: number}
}

export type MapTransform = {
  xOffset: number
  yOffset: number
  scaleX: number
  scaleY: number
  rotation: number
}

export type PaintedPoints = Record<string, string[]>

export type UploadData = {
  imageUrl: string
  mapName: string
  alignmentPoints: AlignmentPoint[]
  transform: MapTransform
  legendSets: LegendSet[]
  paintedPoints: PaintedPoints
}

type UploadState = {
  data: UploadData
  currentWindow: UploadWindow
}

type UploadContextValue = {
  data: UploadData
  setData: (next: UploadData) => void
  currentWindow: UploadWindow
  setCurrentWindow: (next: UploadWindow) => void
}

const STORAGE_KEY = 'upload-state'

export const DEFAULT_LEGEND_COLORS = [
  '#e63946',
  '#f4a261',
  '#e9c46a',
  '#2a9d8f',
  '#264653',
  '#457b9d',
  '#8ab17d',
  '#6d597a',
  '#b56576',
  '#ff7b00',
  '#8338ec',
  '#3a86ff',
]

export function createLegendValue(index: number): LegendValue {
  return {
    id: crypto.randomUUID(),
    label: '',
    color:
      DEFAULT_LEGEND_COLORS[index % DEFAULT_LEGEND_COLORS.length] ?? '#999999',
  }
}

export const DEFAULT_ALIGNMENT_POINTS: AlignmentPoint[] = [
  {
    id: 'lt-lv-sea',
    label: 'Lietuvos – Baltijos jūros – Latvijos sankirta',
    base: {x: 182.1, y: 410.6},
    overlay: {x: 182.1, y: 410.6},
  },
  {
    id: 'lt-lv-by',
    label: 'Lietuvos – Latvijos – Baltarusijos sankirta',
    base: {x: 3666.4, y: 846.1},
    overlay: {x: 3666.4, y: 846.1},
  },
  {
    id: 'lt-by-pl',
    label: 'Lietuvos – Baltarusijos – Lenkijos sankirta',
    base: {x: 1670.9, y: 2746.7},
    overlay: {x: 1670.9, y: 2746.7},
  },
  {
    id: 'lt-pl-ru',
    label: 'Lietuvos – Lenkijos – Rusijos sankirta',
    base: {x: 1235.3, y: 2311.1},
    overlay: {x: 1235.3, y: 2311.1},
  },
  {
    id: 'lt-ru-sea',
    label: 'Lietuvos – Rusijos – Baltijos jūros sankirta',
    base: {x: 277.2, y: 1321.3},
    overlay: {x: 277.2, y: 1321.3},
  },
]

const DEFAULT_TRANSFORM: MapTransform = {
  xOffset: 0,
  yOffset: 0,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
}

const DEFAULT_STATE: UploadState = {
  data: {
    imageUrl: '',
    mapName: '',
    alignmentPoints: DEFAULT_ALIGNMENT_POINTS,
    transform: DEFAULT_TRANSFORM,
    legendSets: [],
    paintedPoints: {},
  },
  currentWindow: 'upload-adjust',
}

const VALID_WINDOWS = new Set<UploadWindow>([
  'upload-adjust',
  'name-legend',
  'painting',
  'preview',
])

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function nonZeroFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value !== 0
    ? value
    : fallback
}

function isPoint(value: unknown): value is {x: number; y: number} {
  if (!value || typeof value !== 'object') return false
  const point = value as {x?: unknown; y?: unknown}
  return (
    typeof point.x === 'number' &&
    Number.isFinite(point.x) &&
    typeof point.y === 'number' &&
    Number.isFinite(point.y)
  )
}

function isLegendPoint(value: unknown): value is LegendPoint {
  return isPoint(value)
}

function isLegendValue(value: unknown): value is LegendValue {
  if (!value || typeof value !== 'object') return false
  const v = value as Partial<LegendValue>
  return (
    typeof v.id === 'string' &&
    typeof v.label === 'string' &&
    typeof v.color === 'string'
  )
}

function isLegendSet(value: unknown): value is LegendSet {
  if (!value || typeof value !== 'object') return false
  const set = value as Partial<LegendSet>
  return (
    typeof set.name === 'string' &&
    Array.isArray(set.values) &&
    set.values.every(isLegendValue) &&
    (set.points === undefined ||
      (Array.isArray(set.points) &&
        set.points.length === 2 &&
        set.points.every(isLegendPoint)))
  )
}

function isPaintedPoints(value: unknown): value is PaintedPoints {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return Object.entries(value as Record<string, unknown>).every(
    ([k, v]) =>
      typeof k === 'string' &&
      Array.isArray(v) &&
      v.every((id) => typeof id === 'string')
  )
}

function loadState(): UploadState {
  if (typeof localStorage === 'undefined') return DEFAULT_STATE
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as Partial<UploadState>
    const currentWindow = VALID_WINDOWS.has(
      parsed.currentWindow as UploadWindow
    )
      ? (parsed.currentWindow as UploadWindow)
      : DEFAULT_STATE.currentWindow
    return {
      data: {
        imageUrl:
          typeof parsed.data?.imageUrl === 'string'
            ? parsed.data.imageUrl
            : DEFAULT_STATE.data.imageUrl,
        mapName:
          typeof parsed.data?.mapName === 'string'
            ? parsed.data.mapName
            : DEFAULT_STATE.data.mapName,
        alignmentPoints: DEFAULT_STATE.data.alignmentPoints.map((point) => {
          const saved = Array.isArray(parsed.data?.alignmentPoints)
            ? (parsed.data?.alignmentPoints as Partial<AlignmentPoint>[]).find(
                (p) => p?.id === point.id
              )
            : undefined
          return isPoint(saved?.overlay)
            ? {...point, overlay: {x: saved.overlay.x, y: saved.overlay.y}}
            : point
        }),
        transform:
          parsed.data?.transform && typeof parsed.data.transform === 'object'
            ? {
                xOffset: finiteNumber(
                  (parsed.data.transform as MapTransform).xOffset,
                  DEFAULT_STATE.data.transform.xOffset
                ),
                yOffset: finiteNumber(
                  (parsed.data.transform as MapTransform).yOffset,
                  DEFAULT_STATE.data.transform.yOffset
                ),
                scaleX: nonZeroFiniteNumber(
                  (parsed.data.transform as MapTransform).scaleX,
                  DEFAULT_STATE.data.transform.scaleX
                ),
                scaleY: nonZeroFiniteNumber(
                  (parsed.data.transform as MapTransform).scaleY,
                  DEFAULT_STATE.data.transform.scaleY
                ),
                rotation: finiteNumber(
                  (parsed.data.transform as MapTransform).rotation,
                  DEFAULT_STATE.data.transform.rotation
                ),
              }
            : DEFAULT_STATE.data.transform,
        legendSets: Array.isArray(parsed.data?.legendSets)
          ? parsed.data.legendSets.filter(isLegendSet)
          : DEFAULT_STATE.data.legendSets,
        paintedPoints: isPaintedPoints(parsed.data?.paintedPoints)
          ? parsed.data.paintedPoints
          : DEFAULT_STATE.data.paintedPoints,
      },
      currentWindow,
    }
  } catch {
    return DEFAULT_STATE
  }
}

const UploadContext = createContext<UploadContextValue | undefined>(undefined)

export function useUpload() {
  const value = useContext(UploadContext)
  if (!value) {
    throw new Error('useUpload must be used within UploadProvider')
  }
  return value
}

export function UploadProvider({children}: {children: ReactNode}) {
  const [state, setState] = useState<UploadState>(loadState)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const setData = (next: UploadData) => {
    setState((current) => ({...current, data: next}))
  }

  const setCurrentWindow = (next: UploadWindow) => {
    setState((current) => ({...current, currentWindow: next}))
  }

  return (
    <UploadContext.Provider
      value={{
        data: state.data,
        setData,
        currentWindow: state.currentWindow,
        setCurrentWindow,
      }}
    >
      {children}
    </UploadContext.Provider>
  )
}
