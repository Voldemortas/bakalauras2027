import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {AdjustWindow} from './AdjustWindow.tsx'
import {LegendWindow} from './LegendWindow.tsx'
import type {MapBase} from './mapDraft.ts'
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
  const {bases, draft, update, viewBox, isEditing, isSaving} = useMapDraft()
  const isAwaitingSvg = (id: MapWindow) =>
    !viewBox &&
    (isEditing ? id === 'painting' || id === 'preview' : id !== 'adjust')
  const steps = WINDOWS.map((step) => ({
    ...step,
    disabled: isSaving || !bases.length || isAwaitingSvg(step.id),
  }))
  const View = VIEWS[draft.currentWindow]

  return (
    <main className="map">
      <StepBar
        title={title}
        steps={steps}
        current={draft.currentWindow}
        onSelect={(currentWindow) => update({currentWindow})}
      />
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
}: {
  bases: MapBase[]
  tagHints: string[]
}) {
  return (
    <MapDraftProvider bases={bases} tagHints={tagHints}>
      <MapWizard title="Naujas žemėlapis" />
    </MapDraftProvider>
  )
}
