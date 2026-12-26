import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {CalibrationWindow} from './CalibrationWindow.tsx'
import {ReviewWindow} from './ReviewWindow.tsx'
import {
  BaseUploadProvider,
  useBaseUpload,
  type BaseWindow,
  type SavedBase,
} from './useBaseUpload.tsx'

const WINDOWS: Step<BaseWindow>[] = [
  {id: 'calibration', label: 'Kalibravimas'},
  {id: 'review', label: 'Peržiūra'},
]

function BaseEditor({name}: {name: string}) {
  const {currentWindow, setCurrentWindow} = useBaseUpload()

  return (
    <main className="base">
      <StepBar
        title={`Redagavimas: ${name}`}
        steps={WINDOWS}
        current={currentWindow}
        onSelect={setCurrentWindow}
      />
      {currentWindow === 'review' ? (
        <div className="base__window">
          <ReviewWindow />
        </div>
      ) : (
        <CalibrationWindow />
      )}
    </main>
  )
}

export default function BaseEdit({base}: {base: SavedBase}) {
  return (
    <BaseUploadProvider saved={base}>
      <BaseEditor name={base.name} />
    </BaseUploadProvider>
  )
}
