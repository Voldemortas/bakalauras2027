import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  findRegions,
  findShapes,
  isSvgUrl,
  parseRegex,
  parseSvg,
  type ParsedSvg,
  type RegionInfo,
  type RegionOutline,
  type ViewBox,
} from './parseBaseSvg.ts'
import type {CalibrationPoint, Point} from './calibration.ts'

export const SVG_URL_DELAY_MS = 300

type LoadedSvg = {url: string; svg: ParsedSvg | null; failed: boolean}
type StoredPoints = {url: string; points: CalibrationPoint[]}
type StoredNames = {url: string; names: ReadonlyMap<string, string>}
type ReviewedRegion = RegionInfo & {sourceName: string}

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
  regions: ReviewedRegion[]
  shapes: RegionOutline[]
  editedNames: ReadonlyMap<string, string>
  setRegionName: (code: string, name: string) => void
  viewBox: ViewBox | null
  isPreviewBroken: boolean
  setPreviewBroken: (broken: boolean) => void
  points: CalibrationPoint[]
  addPoint: (point: Point) => number
  setPointLabel: (id: number, label: string) => void
  removePoint: (id: number) => void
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
  return loaded.svg ? 'ready' : 'invalid-svg'
}

export function BaseUploadProvider({children}: {children: ReactNode}) {
  const [currentWindow, setCurrentWindow] = useState<BaseWindow>('source')
  const [svgUrl, setSvgUrl] = useState('')
  const [name, setName] = useState('')
  const [pattern, setPattern] = useState('')
  const [loaded, setLoaded] = useState<LoadedSvg | null>(null)
  const [stored, setStored] = useState<StoredPoints>({url: '', points: []})
  const lastPointId = useRef(0)
  const [renamed, setRenamed] = useState<StoredNames>({
    url: '',
    names: new Map(),
  })
  const [brokenUrl, setBrokenUrl] = useState('')
  const typedUrl = svgUrl.trim()
  const url = useDebounced(typedUrl, SVG_URL_DELAY_MS)

  useEffect(() => {
    if (!isSvgUrl(url)) return
    const controller = new AbortController()
    const load = async () => {
      try {
        const response = await fetch(url, {signal: controller.signal})
        if (!response.ok) throw new Error(response.statusText)
        const svg = parseSvg(await response.text())
        if (!controller.signal.aborted) {
          setLoaded({url, svg, failed: false})
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoaded({url, svg: null, failed: true})
        }
      }
    }
    void load()
    return () => controller.abort()
  }, [url])

  const svgStatus = statusOf(typedUrl, url, loaded)
  const regex = pattern ? parseRegex(pattern) : null
  const svg = svgStatus === 'ready' ? loaded!.svg! : null
  const editedNames =
    renamed.url === typedUrl ? renamed.names : new Map<string, string>()
  const regions = (svg && regex ? findRegions(svg.paths, regex) : []).map(
    ({code, name}) => ({
      code,
      name: editedNames.get(code)?.trim() || name,
      sourceName: name,
    })
  )
  const shapes = svg && regex ? findShapes(svg.paths, regex) : []
  const points = stored.url === typedUrl ? stored.points : []

  const changePoints = (
    change: (points: CalibrationPoint[]) => CalibrationPoint[]
  ) =>
    setStored((previous) => ({
      url: typedUrl,
      points: change(previous.url === typedUrl ? previous.points : []),
    }))

  const addPoint = (point: Point) => {
    const id = ++lastPointId.current
    changePoints((all) => [...all, {id, label: '', ...point}])
    return id
  }
  const setPointLabel = (id: number, label: string) =>
    changePoints((all) =>
      all.map((point) => (point.id === id ? {...point, label} : point))
    )
  const removePoint = (id: number) =>
    changePoints((all) => all.filter((point) => point.id !== id))

  const setRegionName = (code: string, name: string) =>
    setRenamed((previous) => ({
      url: typedUrl,
      names: new Map(previous.url === typedUrl ? previous.names : []).set(
        code,
        name
      ),
    }))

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
        shapes,
        editedNames,
        setRegionName,
        viewBox: svg?.viewBox ?? null,
        isPreviewBroken: svg !== null && brokenUrl === typedUrl,
        setPreviewBroken: (broken) => setBrokenUrl(broken ? typedUrl : ''),
        points,
        addPoint,
        setPointLabel,
        removePoint,
      }}
    >
      {children}
    </BaseUploadContext.Provider>
  )
}
