import {useEffect} from 'react'
import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {useHashTab} from 'src/routes/common/useHashTab.ts'
import {AdjustWindow} from './AdjustWindow.tsx'
import {LegendWindow} from './LegendWindow.tsx'
import type {MapBase, MapRecord} from './mapDraft.ts'
import {PaintingWindow} from './PaintingWindow.tsx'
import {PreviewWindow} from './PreviewWindow.tsx'
import {SaveWindow} from './SaveWindow.tsx'
import {MapDraftProvider, useMapDraft, type MapWindow} from './useMapDraft.tsx'

const WINDOWS: Step<MapWindow>[] = [
  {id: 'adjust', label: 'Įkėlimas ir derinimas'},
  {id: 'legend', label: 'Pavadinimas ir legenda'},
  {id: 'painting', label: 'Dažymas'},
  {id: 'preview', label: 'Peržiūra'},
  {id: 'save', label: 'Išsaugojimas'},
]

const VIEWS: Record<MapWindow, () => React.ReactNode> = {
  adjust: AdjustWindow,
  legend: LegendWindow,
  painting: PaintingWindow,
  preview: PreviewWindow,
  save: SaveWindow,
}

export function MapWizard({title}: {title: string}) {
  const {
    bases,
    draft,
    update,
    viewBox,
    isEditing,
    isSaving,
    isCopyBaseMissing,
    hasSvgFailed,
  } = useMapDraft()
  const isAwaitingSvg = (id: MapWindow) =>
    !viewBox &&
    (isEditing ? id === 'painting' || id === 'preview' : id !== 'adjust')
  const steps = WINDOWS.map((step) => ({
    ...step,
    disabled: isSaving || !bases.length || isAwaitingSvg(step.id),
  }))
  const View = VIEWS[draft.currentWindow]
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

  return (
    <main className="map">
      <StepBar
        title={title}
        steps={steps}
        current={draft.currentWindow}
        onSelect={(currentWindow) => update({currentWindow})}
      />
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
        <View />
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
      <MapWizard title="Naujas žemėlapis" />
    </MapDraftProvider>
  )
}
