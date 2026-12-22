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

type LegendSet = {
  name: string
  values: string[]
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

export type UploadData = {
  imageUrl: string
  alignmentPoints: AlignmentPoint[]
  transform: MapTransform
  legendSets: LegendSet[]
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

export const defaultAlignmentPoints: AlignmentPoint[] = [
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

const defaultTransform: MapTransform = {
  xOffset: 0,
  yOffset: 0,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
}

const defaultState: UploadState = {
  data: {
    imageUrl: '',
    alignmentPoints: defaultAlignmentPoints,
    transform: defaultTransform,
    legendSets: [],
  },
  currentWindow: 'upload-adjust',
}

const validWindows = new Set<UploadWindow>([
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

function loadState(): UploadState {
  if (typeof localStorage === 'undefined') return defaultState
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState
    const parsed = JSON.parse(raw) as Partial<UploadState>
    const currentWindow = validWindows.has(parsed.currentWindow as UploadWindow)
      ? (parsed.currentWindow as UploadWindow)
      : defaultState.currentWindow
    return {
      data: {
        imageUrl:
          typeof parsed.data?.imageUrl === 'string'
            ? parsed.data.imageUrl
            : defaultState.data.imageUrl,
        alignmentPoints: defaultState.data.alignmentPoints.map((point) => {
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
                  defaultState.data.transform.xOffset
                ),
                yOffset: finiteNumber(
                  (parsed.data.transform as MapTransform).yOffset,
                  defaultState.data.transform.yOffset
                ),
                scaleX: nonZeroFiniteNumber(
                  (parsed.data.transform as MapTransform).scaleX,
                  defaultState.data.transform.scaleX
                ),
                scaleY: nonZeroFiniteNumber(
                  (parsed.data.transform as MapTransform).scaleY,
                  defaultState.data.transform.scaleY
                ),
                rotation: finiteNumber(
                  (parsed.data.transform as MapTransform).rotation,
                  defaultState.data.transform.rotation
                ),
              }
            : defaultState.data.transform,
        legendSets: Array.isArray(parsed.data?.legendSets)
          ? parsed.data.legendSets
          : defaultState.data.legendSets,
      },
      currentWindow,
    }
  } catch {
    return defaultState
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
