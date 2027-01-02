import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {useHashTab} from 'src/routes/common/useHashTab.ts'
import {filledBaseSteps} from './baseDraft.ts'
import {BaseSaveBar} from './BaseSaveBar.tsx'
import {CalibrationWindow} from './CalibrationWindow.tsx'
import {LegendAreaWindow} from './LegendAreaWindow.tsx'
import {RegionsWindow} from './RegionsWindow.tsx'
import {SaveWindow} from './SaveWindow.tsx'
import {SourceWindow} from './SourceWindow.tsx'
import {BaseFormProvider, useBaseForm, type BaseWindow} from './useBaseForm.tsx'

const WINDOWS: Step<BaseWindow>[] = [
  {id: 'source', label: 'Šaltinis'},
  {id: 'calibration', label: 'Kalibravimas'},
  {id: 'regions', label: 'Peržiūra'},
  {id: 'legend', label: 'Legenda'},
  {id: 'save', label: 'Išsaugojimas'},
]

function BaseWindowView() {
  const {currentWindow} = useBaseForm()

  if (currentWindow === 'source') return <SourceWindow />
  if (currentWindow === 'calibration') return <CalibrationWindow />
  if (currentWindow === 'legend') return <LegendAreaWindow />
  if (currentWindow === 'regions') return <RegionsWindow />
  return (
    <div className="base__window container">
      <SaveWindow />
    </div>
  )
}

function BaseWizard() {
  const {
    currentWindow,
    setCurrentWindow,
    viewBox,
    isPreviewBroken,
    isSaving,
    draft,
  } = useBaseForm()
  const filled = filledBaseSteps(draft)
  const steps = WINDOWS.map((step) => ({
    ...step,
    done: filled[step.id],
    disabled:
      isSaving || (step.id !== 'source' && (!viewBox || isPreviewBroken)),
  }))
  useHashTab(
    currentWindow,
    steps.filter(({disabled}) => !disabled).map(({id}) => id),
    setCurrentWindow
  )

  return (
    <main className="base">
      <StepBar
        title="Naujas žemėlapio pagrindas"
        steps={steps}
        current={currentWindow}
        onSelect={setCurrentWindow}
      >
        <BaseSaveBar />
      </StepBar>
      <div className="base__content" inert={isSaving}>
        <BaseWindowView />
      </div>
    </main>
  )
}

export default function BaseNew() {
  return (
    <BaseFormProvider>
      <BaseWizard />
    </BaseFormProvider>
  )
}
