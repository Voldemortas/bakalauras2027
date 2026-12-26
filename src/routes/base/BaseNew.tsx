import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {CalibrationWindow} from './CalibrationWindow.tsx'
import {ReviewWindow} from './ReviewWindow.tsx'
import {SaveWindow} from './SaveWindow.tsx'
import {SourceWindow} from './SourceWindow.tsx'
import {
  BaseUploadProvider,
  useBaseUpload,
  type BaseWindow,
} from './useBaseUpload.tsx'

const WINDOWS: Step<BaseWindow>[] = [
  {id: 'source', label: 'Šaltinis'},
  {id: 'calibration', label: 'Kalibravimas'},
  {id: 'review', label: 'Peržiūra'},
  {id: 'save', label: 'Išsaugojimas'},
]

function BaseWindowView() {
  const {currentWindow} = useBaseUpload()

  if (currentWindow === 'source') return <SourceWindow />
  if (currentWindow === 'calibration') return <CalibrationWindow />
  return (
    <div className="base__window">
      {currentWindow === 'review' ? <ReviewWindow /> : <SaveWindow />}
    </div>
  )
}

function BaseWizard() {
  const {currentWindow, setCurrentWindow, viewBox, isPreviewBroken, isSaving} =
    useBaseUpload()
  const steps = WINDOWS.map((step) => ({
    ...step,
    disabled:
      isSaving || (step.id !== 'source' && (!viewBox || isPreviewBroken)),
  }))

  return (
    <main className="base">
      <StepBar
        title="Naujas žemėlapio pagrindas"
        steps={steps}
        current={currentWindow}
        onSelect={setCurrentWindow}
      />
      <BaseWindowView />
    </main>
  )
}

export default function BaseNew() {
  return (
    <BaseUploadProvider>
      <BaseWizard />
    </BaseUploadProvider>
  )
}
