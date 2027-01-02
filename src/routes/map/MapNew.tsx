import {useEffect} from 'react'
import {SaveBar} from 'src/routes/common/SaveBar.tsx'
import {pageTitle} from 'src/routes/common/pageTitle.ts'
import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {useHashTab} from 'src/routes/common/useHashTab.ts'
import {AdjustWindow} from './AdjustWindow.tsx'
import {LegendWindow} from './LegendWindow.tsx'
import {
  filledSteps,
  mapProblems,
  type MapBase,
  type MapRecord,
} from './mapDraft.ts'
import {plainText, renderMarkup} from './markup.tsx'
import {PaintingWindow} from './PaintingWindow.tsx'
import {PreviewWindow} from './PreviewWindow.tsx'
import {SaveWindow} from './SaveWindow.tsx'
import {MapDraftProvider, useMapDraft, type MapWindow} from './useMapDraft.tsx'

const WINDOWS: Step<MapWindow>[] = [
  {id: 'adjust', label: 'Derinimas'},
  {id: 'legend', label: 'Legenda'},
  {id: 'painting', label: 'Dažymas'},
  {id: 'preview', label: 'Peržiūra'},
  {id: 'save', label: 'Informacija'},
]

const VIEWS: Record<MapWindow, () => React.ReactNode> = {
  adjust: AdjustWindow,
  legend: LegendWindow,
  painting: PaintingWindow,
  preview: PreviewWindow,
  save: SaveWindow,
}

export function MapWizard() {
  const {
    bases,
    draft,
    update,
    viewBox,
    isEditing,
    savedName,
    savedCode,
    isSaving,
    isSaved,
    hasUnsavedChanges,
    saveError,
    save,
    payload,
    isCopyBaseMissing,
    hasSvgFailed,
  } = useMapDraft()
  const isAwaitingSvg = (id: MapWindow) =>
    !viewBox &&
    (isEditing ? id === 'painting' || id === 'preview' : id !== 'adjust')
  const filled = filledSteps(payload)
  const steps = WINDOWS.map((step) => ({
    ...step,
    done: filled[step.id],
    disabled: isSaving || !bases.length || isAwaitingSvg(step.id),
  }))
  const View = VIEWS[draft.currentWindow]
  const svgProblems =
    isEditing || !payload.baseId || viewBox
      ? []
      : [hasSvgFailed ? 'Nepavyko įkelti SVG.' : 'Dar įkeliamas pagrindo SVG.']
  const isStranded = hasSvgFailed && isAwaitingSvg(draft.currentWindow)
  useEffect(() => {
    if (isStranded) update({currentWindow: 'adjust'})
  })
  const openable = WINDOWS.map(({id}) => id).filter(
    (id) =>
      !isSaving &&
      bases.length &&
      !(isAwaitingSvg(id) && (!draft.baseId || hasSvgFailed))
  )
  useHashTab(draft.currentWindow, openable, (currentWindow) =>
    update({currentWindow})
  )

  useEffect(() => {
    if (isEditing) document.title = pageTitle(plainText(savedName))
  }, [isEditing, savedName])

  return (
    <main className="map">
      <StepBar
        code={isEditing ? savedCode : ''}
        title={isEditing ? renderMarkup(savedName) : 'Naujas žemėlapis'}
        steps={steps}
        current={draft.currentWindow}
        onSelect={(currentWindow) => update({currentWindow})}
      >
        <SaveBar
          problems={[...mapProblems(payload), ...svgProblems]}
          isSaving={isSaving}
          isSaved={isSaved}
          hasUnsavedChanges={hasUnsavedChanges}
          error={saveError}
          onSave={() => void save()}
        />
      </StepBar>
      {isCopyBaseMissing && bases.length && !draft.baseId ? (
        <p className="map-status" role="status">
          Kopijuojamo žemėlapio pagrindas nebepaskelbtas, tad pasirink kitą.
          Regionus reikės nudažyti iš naujo.
        </p>
      ) : null}
      {!bases.length ? (
        <p className="map-status">Pagrindų dar nėra.</p>
      ) : isAwaitingSvg(draft.currentWindow) ? (
        <p className="map-status">Įkeliama…</p>
      ) : (
        <div className="map__window" inert={isSaving}>
          <View />
        </div>
      )}
    </main>
  )
}

export default function MapNew({
  bases,
  tagHints,
  copy,
}: {
  bases: MapBase[]
  tagHints: string[]
  copy?: MapRecord['map']
}) {
  return (
    <MapDraftProvider bases={bases} tagHints={tagHints} copy={copy}>
      <MapWizard />
    </MapDraftProvider>
  )
}
