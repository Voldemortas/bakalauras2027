import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {useHashTab} from 'src/routes/common/useHashTab.ts'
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
  const {currentWindow, setCurrentWindow, svgStatus, isSaving} = useBaseForm()
  const steps = WINDOWS.map((step) => ({...step, disabled: isSaving}))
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
        ) : (
          <div className="base__window container">
            {currentWindow === 'regions' ? <RegionsWindow /> : <SaveWindow />}
          </div>
        )}
      </div>
    </main>
  )
}

export default function BaseEdit(record: BaseRecord) {
  return (
    <BaseFormProvider record={record}>
      <BaseEditor title={`Redaguojama: ${record.base.name}`} />
    </BaseFormProvider>
  )
}
