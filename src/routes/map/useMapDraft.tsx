import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {writeAddress} from 'src/routes/common/address.ts'
import type {Point} from 'src/routes/base/calibration.ts'
import type {ViewBox} from 'src/routes/base/parseBaseSvg.ts'
import {useLoadSvg} from 'src/routes/base/useLoadSvg.ts'
import {
  DEFAULT_TRANSFORM,
  type AlignmentPoint,
  type MapBase,
  type MapPayload,
  type MapRecord,
  type MapTransform,
} from './mapDraft.ts'
import {mapOutlines, type MapRegionOutline} from './mapOutlines.ts'
import type {PaintHistory} from './paintHistory.ts'
import {paintedRegions} from './paintedRegions.ts'

export type MapWindow = 'adjust' | 'legend' | 'painting' | 'preview' | 'save'

export type LegendValue = {id: string; label: string; color: string}

export type PaintedRegions = Record<string, string[]>

export type MapDraft = {
  currentWindow: MapWindow
  baseId: string
  name: string
  photoUrl: string
  isPublished: boolean
  showNoData: boolean
  mapCode: string
  source: string
  tags: string[]
  transform: MapTransform
  alignmentPoints: AlignmentPoint[]
  legendArea: Point[]
  legends: LegendValue[]
} & PaintHistory

type DraftPatch =
  Partial<MapDraft> | ((previous: MapDraft) => Partial<MapDraft>)

type MapDraftContextValue = {
  bases: MapBase[]
  tagHints: string[]
  base: MapBase | undefined
  viewBox: ViewBox | null
  hasSvgFailed: boolean
  outlines: MapRegionOutline[]
  draft: MapDraft
  update: (patch: DraftPatch) => void
  selectBase: (id: string) => void
  resetAlignment: () => void
  payload: MapPayload
  save: () => Promise<void>
  isEditing: boolean
  hasSavedAlignment: boolean
  isCopyBaseMissing: boolean
  savedName: string
  savedCode: string
  hasUnsavedChanges: boolean
  isSaved: boolean
  isSaving: boolean
  saveError: string
}

const LEGEND_COLORS = [
  '#a51d2d',
  '#c64600',
  '#e5a50a',
  '#26a269',
  '#1a5fb4',
  '#613583',
  '#63452c',
  '#f66151',
  '#ffbe6f',
  '#f9f06b',
  '#8ff0a4',
  '#99c1f1',
  '#dc8add',
  '#cdab8f',
]

export function createLegendValue(existing: LegendValue[]): LegendValue {
  const used = new Set(existing.map(({color}) => color))
  return {
    id: crypto.randomUUID(),
    label: '',
    color:
      LEGEND_COLORS.find((color) => !used.has(color)) ??
      LEGEND_COLORS[existing.length % LEGEND_COLORS.length]!,
  }
}

export function alignmentOf(base: MapBase | undefined): AlignmentPoint[] {
  return (base?.points ?? []).map(({label, x, y}) => ({
    label,
    base: {x, y},
    overlay: {x, y},
  }))
}

function emptyDraft(): MapDraft {
  return {
    currentWindow: 'adjust',
    baseId: '',
    name: '',
    photoUrl: '',
    isPublished: true,
    showNoData: true,
    mapCode: '',
    source: '',
    tags: [],
    transform: DEFAULT_TRANSFORM,
    alignmentPoints: [],
    legendArea: [],
    legends: [createLegendValue([])],
    painted: {},
    past: [],
    future: [],
  }
}

function savedDraft(map: MapRecord['map']): MapDraft {
  return {
    ...map,
    currentWindow: 'adjust',
    legendArea: map.legendArea ?? [],
    legends: map.legends.map(({id, label, color}) => ({id, label, color})),
    painted: paintedRegions(map.legends),
    past: [],
    future: [],
  }
}

function copiedDraft(map: MapRecord['map'], bases: MapBase[]): MapDraft {
  const draft = savedDraft(map)
  if (bases.some(({id}) => id === map.baseId)) return draft
  return {
    ...draft,
    baseId: '',
    alignmentPoints: [],
    transform: DEFAULT_TRANSFORM,
    painted: {},
  }
}

function toPayload(draft: MapDraft): MapPayload {
  const {name, baseId, photoUrl, isPublished, transform} = draft
  const {showNoData, mapCode, source, tags} = draft
  const {alignmentPoints, legendArea, legends, painted} = draft
  return {
    name,
    baseId,
    photoUrl,
    isPublished,
    showNoData,
    mapCode,
    source,
    tags,
    transform,
    alignmentPoints,
    legendArea: legendArea.length === 2 ? legendArea : null,
    legends: legends.map(({id, label, color}) => ({
      label,
      color,
      regions: Object.keys(painted)
        .filter((region) => painted[region]!.includes(id))
        .sort(),
    })),
  }
}

function contentOf(draft: MapDraft): string {
  return JSON.stringify([toPayload(draft), draft.legendArea])
}

const MapDraftContext = createContext<MapDraftContextValue | undefined>(
  undefined
)

export function useMapDraft() {
  const value = useContext(MapDraftContext)
  if (!value) {
    throw new Error('useMapDraft must be used within MapDraftProvider')
  }
  return value
}

export function MapDraftProvider({
  bases,
  record,
  copy,
  tagHints = [],
  children,
}: {
  bases: MapBase[]
  tagHints?: string[]
  record?: MapRecord
  copy?: MapRecord['map']
  children: ReactNode
}) {
  const [initialDraft] = useState(() => {
    if (record) return savedDraft(record.map)
    return copy ? copiedDraft(copy, bases) : emptyDraft()
  })
  const [draft, setDraft] = useState(initialDraft)
  const [baseline, setBaseline] = useState(initialDraft)
  const [isSaved, setSaved] = useState(false)
  const [savedId, setSavedId] = useState(record?.id)
  const isEditing = savedId !== undefined
  const isLeavingSaved = useRef(false)
  const [isSaving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const base = bases.find(({id}) => id === draft.baseId)
  const loaded = useLoadSvg(base?.svgUrl ?? '')
  const current = loaded && loaded.url === base?.svgUrl ? loaded : null
  const svg = current?.svg
  const viewBox = svg?.viewBox ?? null

  const outlines = useMemo(
    () => (svg && base ? mapOutlines(svg, base.regions) : []),
    [svg, base]
  )

  const update = (patch: DraftPatch) => {
    if (
      typeof patch === 'function' ||
      Object.keys(patch).some((key) => key !== 'currentWindow')
    ) {
      setSaveError('')
      setSaved(false)
    }
    setDraft((previous) => ({
      ...previous,
      ...(typeof patch === 'function' ? patch(previous) : patch),
    }))
  }

  const selectBase = (id: string) => {
    if (
      Object.keys(draft.painted).length &&
      !window.confirm('Pakeitus pagrindą dažymas bus prarastas. Ar tęsti?')
    ) {
      return
    }
    update({
      baseId: id,
      alignmentPoints: alignmentOf(bases.find((option) => option.id === id)),
      transform: DEFAULT_TRANSFORM,
      painted: {},
      past: [],
      future: [],
    })
  }

  const hasSavedAlignment = isEditing || copy !== undefined

  const resetAlignment = () => {
    const {alignmentPoints, transform} =
      hasSavedAlignment && draft.baseId === baseline.baseId
        ? baseline
        : {alignmentPoints: alignmentOf(base), transform: DEFAULT_TRANSFORM}
    update({alignmentPoints, transform})
  }

  const hasUnsavedChanges = contentOf(draft) !== contentOf(baseline)

  useEffect(() => {
    if (!hasUnsavedChanges) return
    const warn = (event: BeforeUnloadEvent) => {
      if (!isLeavingSaved.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasUnsavedChanges])

  const payload = toPayload(draft)

  const save = async () => {
    setSaving(true)
    setSaved(false)
    setSaveError('')
    const fail = (...reasons: string[]) => {
      setSaveError(['Nepavyko išsaugoti.', ...reasons].join(' '))
      setSaving(false)
    }
    let response: Response
    try {
      response = await fetch(isEditing ? `/map/${savedId}` : '/map/new', {
        method: isEditing ? 'PUT' : 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      })
    } catch {
      return fail('Nepavyko pasiekti serverio.')
    }
    const result = (await response.json().catch(() => ({}))) as {
      id?: string
      errors?: string[]
    }
    const keepEditing = () => {
      setBaseline(draft)
      setSaved(true)
      setSaving(false)
    }
    if (response.ok && isEditing) return keepEditing()
    if (response.ok && result.id && copy) {
      setSavedId(result.id)
      writeAddress(`/map/${result.id}/edit${window.location.hash}`)
      return keepEditing()
    }
    if (response.ok && result.id) {
      isLeavingSaved.current = true
      window.location.assign(`/map/${result.id}`)
      return
    }
    if (response.status === 404) {
      return fail(
        isEditing
          ? 'Baigėsi prisijungimo sesija arba žemėlapis nebeegzistuoja. Prisijunk kitoje kortelėje ir bandyk dar kartą.'
          : 'Baigėsi prisijungimo sesija – prisijunk kitoje kortelėje ir bandyk dar kartą.'
      )
    }
    fail(...(result.errors ?? [`Serverio klaida (${response.status}).`]))
  }

  return (
    <MapDraftContext.Provider
      value={{
        bases,
        tagHints,
        base,
        viewBox,
        hasSvgFailed: current !== null && !viewBox,
        outlines,
        draft,
        update,
        selectBase,
        resetAlignment,
        payload,
        save,
        isEditing,
        hasSavedAlignment,
        isCopyBaseMissing: copy !== undefined && !initialDraft.baseId,
        savedName: baseline.name,
        savedCode: baseline.mapCode,
        hasUnsavedChanges,
        isSaved,
        isSaving,
        saveError,
      }}
    >
      {children}
    </MapDraftContext.Provider>
  )
}
