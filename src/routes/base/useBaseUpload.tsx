import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  findRegions,
  isSvgUrl,
  parseRegex,
  parseSvgPaths,
  type Region,
  type SvgPath,
} from './parseBaseSvg.ts'

export const SVG_URL_DELAY_MS = 300

type LoadedSvg = {url: string; paths: SvgPath[] | null; failed: boolean}

export type SvgStatus =
  | 'empty'
  | 'typing'
  | 'invalid-url'
  | 'loading'
  | 'failed'
  | 'invalid-svg'
  | 'ready'

export type BaseWindow = 'source' | 'calibration' | 'review' | 'save'

type BaseUploadContextValue = {
  currentWindow: BaseWindow
  setCurrentWindow: (next: BaseWindow) => void
  svgUrl: string
  setSvgUrl: (next: string) => void
  name: string
  setName: (next: string) => void
  pattern: string
  setPattern: (next: string) => void
  svgStatus: SvgStatus
  isPatternInvalid: boolean
  regions: Region[]
}

const BaseUploadContext = createContext<BaseUploadContextValue | undefined>(
  undefined
)

export function useBaseUpload() {
  const value = useContext(BaseUploadContext)
  if (!value) {
    throw new Error('useBaseUpload must be used within BaseUploadProvider')
  }
  return value
}

function useDebounced(value: string, delay: number): string {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

function statusOf(
  typed: string,
  url: string,
  loaded: LoadedSvg | null
): SvgStatus {
  if (!typed) return 'empty'
  if (typed !== url) return 'typing'
  if (!isSvgUrl(url)) return 'invalid-url'
  if (loaded?.url !== url) return 'loading'
  if (loaded.failed) return 'failed'
  return loaded.paths ? 'ready' : 'invalid-svg'
}

export function BaseUploadProvider({children}: {children: ReactNode}) {
  const [currentWindow, setCurrentWindow] = useState<BaseWindow>('source')
  const [svgUrl, setSvgUrl] = useState('')
  const [name, setName] = useState('')
  const [pattern, setPattern] = useState('')
  const [loaded, setLoaded] = useState<LoadedSvg | null>(null)
  const typedUrl = svgUrl.trim()
  const url = useDebounced(typedUrl, SVG_URL_DELAY_MS)

  useEffect(() => {
    if (!isSvgUrl(url)) return
    const controller = new AbortController()
    const load = async () => {
      try {
        const response = await fetch(url, {signal: controller.signal})
        if (!response.ok) throw new Error(response.statusText)
        const paths = parseSvgPaths(await response.text())
        if (!controller.signal.aborted) {
          setLoaded({url, paths, failed: false})
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoaded({url, paths: null, failed: true})
        }
      }
    }
    void load()
    return () => controller.abort()
  }, [url])

  const svgStatus = statusOf(typedUrl, url, loaded)
  const regex = pattern ? parseRegex(pattern) : null
  const regions =
    svgStatus === 'ready' && regex ? findRegions(loaded!.paths!, regex) : []

  return (
    <BaseUploadContext.Provider
      value={{
        currentWindow,
        setCurrentWindow,
        svgUrl,
        setSvgUrl,
        name,
        setName,
        pattern,
        setPattern,
        svgStatus,
        isPatternInvalid: pattern !== '' && !regex,
        regions,
      }}
    >
      {children}
    </BaseUploadContext.Provider>
  )
}
