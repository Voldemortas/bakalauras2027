import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {CalibrationWindow} from './CalibrationWindow.tsx'
import {ReviewWindow} from './ReviewWindow.tsx'
import {SaveWindow} from './SaveWindow.tsx'
import {
  BaseUploadProvider,
  useBaseUpload,
  type BaseWindow,
  type SavedBase,
} from './useBaseUpload.tsx'

const WINDOWS: Step<BaseWindow>[] = [
  {id: 'calibration', label: 'Kalibravimas'},
  {id: 'review', label: 'Peržiūra'},
  {id: 'save', label: 'Išsaugojimas'},
]

function BaseEditor({title}: {title: string}) {
  const {currentWindow, setCurrentWindow, svgStatus, isSaving} = useBaseUpload()
  const steps = WINDOWS.map((step) => ({...step, disabled: isSaving}))

  return (
    <main className="base">
      <StepBar
        title={title}
        steps={steps}
        current={currentWindow}
        onSelect={setCurrentWindow}
      />
      {svgStatus === 'failed' || svgStatus === 'invalid-svg' ? (
        <p className="base-source__error" role="alert">
          Nepavyko įkelti SVG.
        </p>
      ) : null}
      {currentWindow === 'calibration' ? (
        <CalibrationWindow />
      ) : (
        <div className="base__window">
          {currentWindow === 'review' ? <ReviewWindow /> : <SaveWindow />}
        </div>
      )}
    </main>
  )
}

export default function BaseEdit(saved: SavedBase) {
  return (
    <BaseUploadProvider saved={saved}>
      <BaseEditor title={`Redaguojama: ${saved.base.name}`} />
    </BaseUploadProvider>
  )
}
