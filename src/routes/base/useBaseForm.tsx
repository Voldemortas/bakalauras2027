import {pageTitle} from 'src/routes/common/pageTitle.ts'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  findRegions,
  findOutlinesByRegex,
  findOutlinesByCodes,
  isSvgUrl,
  parseRegex,
  type RegionInfo,
  type RegionOutline,
  type ViewBox,
} from './parseBaseSvg.ts'
import type {BaseDraft, BaseRecord} from './baseDraft.ts'
import type {CalibrationPoint, Point} from './calibration.ts'
import type {LegendArea} from './legendArea.ts'
import {useLoadSvg, type LoadedSvg} from './useLoadSvg.ts'

export const SVG_URL_DELAY_MS = 300

type PointsForUrl = {url: string; points: CalibrationPoint[]}
type AreaForUrl = {url: string; area: LegendArea}
type NamesForUrl = {url: string; names: ReadonlyMap<string, string>}
type EditableRegion = RegionInfo & {sourceName: string}

export type SvgStatus =
  | 'empty'
  | 'typing'
  | 'invalid-url'
  | 'loading'
  | 'failed'
  | 'invalid-svg'
  | 'ready'

export type BaseWindow =
  'source' | 'calibration' | 'regions' | 'legend' | 'save'

type BaseFormContextValue = {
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
  regions: EditableRegion[]
  outlines: RegionOutline[]
  editedNames: ReadonlyMap<string, string>
  setRegionName: (code: string, name: string) => void
  viewBox: ViewBox | null
  isPreviewBroken: boolean
  setPreviewBroken: (broken: boolean) => void
  points: CalibrationPoint[]
  addPoint: (point: Point) => number
  setPointLabel: (id: number, label: string) => void
  removePoint: (id: number) => void
  isEditing: boolean
  hasPointChanges: boolean
  restorePoints: () => void
  isSaved: boolean
  hasUnsavedChanges: boolean
  legendArea: LegendArea
  setLegendArea: (next: LegendArea) => void
  specialCharacters: string
  setSpecialCharacters: (next: string) => void
  draft: BaseDraft
  setPublished: (published: boolean) => void
  save: () => Promise<void>
  isSaving: boolean
  saveError: string
}

const BaseFormContext = createContext<BaseFormContextValue | undefined>(
  undefined
)

export function useBaseForm() {
  const value = useContext(BaseFormContext)
  if (!value) {
    throw new Error('useBaseForm must be used within BaseFormProvider')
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

function withIds(points: BaseDraft['points']): CalibrationPoint[] {
  return points.map((point, index) => ({...point, id: index + 1}))
}

export function BaseFormProvider({
  children,
  record,
}: {
  children: ReactNode
  record?: BaseRecord
}) {
  const [baseline, setBaseline] = useState(record?.base)
  const [currentWindow, setCurrentWindow] = useState<BaseWindow>(
    record ? 'calibration' : 'source'
  )
  const [svgUrl, setSvgUrl] = useState(record?.base.svgUrl ?? '')
  const [name, setName] = useState(record?.base.name ?? '')
  const [pattern, setPattern] = useState('')
  const [pointsForUrl, setPointsForUrl] = useState<PointsForUrl>(() => ({
    url: record?.base.svgUrl ?? '',
    points: withIds(record?.base.points ?? []),
  }))
  const lastPointId = useRef(pointsForUrl.points.length)
  const [namesForUrl, setNamesForUrl] = useState<NamesForUrl>({
    url: '',
    names: new Map(),
  })
  const [areaForUrl, setAreaForUrl] = useState<AreaForUrl>({
    url: record?.base.svgUrl ?? '',
    area: record?.base.legendArea ?? null,
  })
  const [specialCharacters, setSpecialCharacters] = useState(
    record?.base.specialCharacters ?? ''
  )
  const [brokenUrl, setBrokenUrl] = useState('')
  const [isPublished, setPublished] = useState(record?.base.isPublished ?? true)
  const [isSaving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [isSaved, setSaved] = useState(false)
  const isLeavingSaved = useRef(false)
  const typedUrl = svgUrl.trim()
  const url = useDebounced(typedUrl, SVG_URL_DELAY_MS)
  const loaded = useLoadSvg(url)

  const svgStatus = statusOf(typedUrl, url, loaded)
  const regex = useMemo(() => (pattern ? parseRegex(pattern) : null), [pattern])
  const svg = svgStatus === 'ready' ? loaded!.svg! : null
  const editedNames =
    namesForUrl.url === typedUrl ? namesForUrl.names : new Map<string, string>()
  const sourceRegions =
    baseline?.regions ?? (svg && regex ? findRegions(svg.paths, regex) : [])
  const regions = sourceRegions.map(({code, name}) => ({
    code,
    name: editedNames.get(code)?.trim() || name,
    sourceName: name,
  }))
  const savedRegions = baseline?.regions
  const outlines = useMemo(() => {
    if (!svg) return []
    if (savedRegions) {
      return findOutlinesByCodes(
        svg.paths,
        savedRegions.map(({code}) => code)
      )
    }
    return regex ? findOutlinesByRegex(svg.paths, regex) : []
  }, [svg, savedRegions, regex])
  const points = pointsForUrl.url === typedUrl ? pointsForUrl.points : []

  const legendArea = areaForUrl.url === typedUrl ? areaForUrl.area : null

  const changePoints = (
    change: (points: CalibrationPoint[]) => CalibrationPoint[]
  ) =>
    setPointsForUrl((previous) => ({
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

  const restorePoints = () => {
    const restored = withIds(baseline?.points ?? []).map((point) => ({
      ...point,
      id: ++lastPointId.current,
    }))
    changePoints(() => restored)
  }

  const setRegionName = (code: string, name: string) =>
    setNamesForUrl((previous) => ({
      url: typedUrl,
      names: new Map(previous.url === typedUrl ? previous.names : []).set(
        code,
        name
      ),
    }))

  const draft: BaseDraft = {
    name,
    svgUrl: typedUrl,
    isPublished,
    regions: regions.map(({code, name}) => ({code, name})),
    points: points.map(({label, x, y}) => ({label, x, y})),
    legendArea,
    specialCharacters,
  }

  const draftKey = JSON.stringify(draft)
  useEffect(() => {
    setSaveError('')
    setSaved(false)
  }, [draftKey])

  const hasPointChanges =
    baseline !== undefined &&
    JSON.stringify(draft.points) !== JSON.stringify(baseline.points)
  const hasUnsavedChanges = baseline
    ? draftKey !== JSON.stringify(baseline)
    : svgUrl !== '' || name !== '' || pattern !== '' || !isPublished

  useEffect(() => {
    if (!hasUnsavedChanges) return
    const warn = (event: BeforeUnloadEvent) => {
      if (!isLeavingSaved.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasUnsavedChanges])

  const save = async () => {
    if (record?.userMapCount && hasPointChanges) {
      const question = `Pakeisti kalibravimo taškai, o šį pagrindą naudojančių vartotojų žemėlapių yra: ${record.userMapCount}. Ar tikrai išsaugoti?`
      if (!window.confirm(question)) return
    }
    setSaved(false)
    setSaving(true)
    setSaveError('')
    try {
      const response = await fetch(
        record ? `/base/${record.id}` : '/base/new',
        {
          method: record ? 'PUT' : 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(draft),
        }
      )
      const result = (await response.json().catch(() => ({}))) as {
        id?: string
        errors?: string[]
      }
      if (response.ok && record) {
        setBaseline(draft)
        document.title = pageTitle(draft.name)
        setSaved(true)
        setSaving(false)
        return
      }
      if (response.ok && result.id) {
        isLeavingSaved.current = true
        window.location.assign(`/base/${result.id}`)
        return
      }
      setSaveError(['Nepavyko išsaugoti.', ...(result.errors ?? [])].join(' '))
    } catch {
      setSaveError('Nepavyko išsaugoti.')
    }
    setSaving(false)
  }

  return (
    <BaseFormContext.Provider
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
        outlines,
        editedNames,
        setRegionName,
        viewBox: svg?.viewBox ?? null,
        isPreviewBroken: svg !== null && brokenUrl === typedUrl,
        setPreviewBroken: (broken) => setBrokenUrl(broken ? typedUrl : ''),
        points,
        addPoint,
        setPointLabel,
        removePoint,
        isEditing: record !== undefined,
        hasPointChanges,
        restorePoints,
        isSaved,
        hasUnsavedChanges,
        legendArea,
        setLegendArea: (area) => setAreaForUrl({url: typedUrl, area}),
        specialCharacters,
        setSpecialCharacters,
        draft,
        setPublished,
        save,
        isSaving,
        saveError,
      }}
    >
      {children}
    </BaseFormContext.Provider>
  )
}
