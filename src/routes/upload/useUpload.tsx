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

export type UploadData = {
  imageUrl: string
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

const defaultState: UploadState = {
  data: {
    imageUrl: '',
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
