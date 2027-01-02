import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {useHashTab} from 'src/routes/common/useHashTab.ts'
import {filledBaseSteps} from './baseDraft.ts'
import {BaseSaveBar} from './BaseSaveBar.tsx'
import {CalibrationWindow} from './CalibrationWindow.tsx'
import {LegendAreaWindow} from './LegendAreaWindow.tsx'
import {RegionsWindow} from './RegionsWindow.tsx'
import {SaveWindow} from './SaveWindow.tsx'
import {BaseFormProvider, useBaseForm, type BaseWindow} from './useBaseForm.tsx'
import type {BaseRecord} from './baseDraft.ts'

const WINDOWS: Step<BaseWindow>[] = [
  {id: 'calibration', label: 'Kalibravimas'},
  {id: 'regions', label: 'Peržiūra'},
  {id: 'legend', label: 'Legenda'},
  {id: 'save', label: 'Išsaugojimas'},
]

function BaseEditor({title}: {title: string}) {
  const {currentWindow, setCurrentWindow, svgStatus, isSaving, draft} =
    useBaseForm()
  const filled = filledBaseSteps(draft)
  const steps = WINDOWS.map((step) => ({
    ...step,
    done: filled[step.id],
    disabled: isSaving,
  }))
  useHashTab(
    currentWindow,
    steps.filter(({disabled}) => !disabled).map(({id}) => id),
    setCurrentWindow
  )

  return (
    <main className="base">
      <StepBar
        title={title}
        steps={steps}
        current={currentWindow}
        onSelect={setCurrentWindow}
      >
        <BaseSaveBar />
      </StepBar>
      {svgStatus === 'failed' || svgStatus === 'invalid-svg' ? (
        <p className="error-message" role="alert">
          Nepavyko įkelti SVG.
        </p>
      ) : null}
      <div className="base__content" inert={isSaving}>
        {currentWindow === 'calibration' ? (
          <CalibrationWindow />
        ) : currentWindow === 'legend' ? (
          <LegendAreaWindow />
        ) : currentWindow === 'regions' ? (
          <RegionsWindow />
        ) : (
          <div className="base__window container">
            <SaveWindow />
          </div>
        )}
      </div>
    </main>
  )
}

export default function BaseEdit(record: BaseRecord) {
  return (
    <BaseFormProvider record={record}>
      <BaseEditor title={record.base.name} />
    </BaseFormProvider>
  )
}
