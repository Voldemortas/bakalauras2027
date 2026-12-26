import {StepBar, type Step} from 'src/routes/common/StepBar.tsx'
import {NameLegendWindow} from './NameLegendWindow.tsx'
import {PaintingWindow} from './PaintingWindow.tsx'
import {PreviewWindow} from './PreviewWindow.tsx'
import {UploadAdjustWindow} from './UploadAdjustWindow.tsx'
import {UploadProvider, useUpload, type UploadWindow} from './useUpload.tsx'

const WINDOWS: Step<UploadWindow>[] = [
  {id: 'upload-adjust', label: 'Įkėlimas ir derinimas'},
  {id: 'name-legend', label: 'Pavadinimas ir legenda'},
  {id: 'painting', label: 'Dažymas'},
  {id: 'preview', label: 'Peržiūra'},
]

function WindowNav() {
  const {currentWindow, setCurrentWindow} = useUpload()

  return (
    <StepBar
      title="Įkėlimas"
      steps={WINDOWS}
      current={currentWindow}
      onSelect={setCurrentWindow}
    />
  )
}

function UploadWindowView() {
  const {currentWindow} = useUpload()

  if (currentWindow === 'upload-adjust') return <UploadAdjustWindow />
  if (currentWindow === 'name-legend') return <NameLegendWindow />
  if (currentWindow === 'painting') return <PaintingWindow />
  return <PreviewWindow />
}

export default function Upload() {
  return (
    <UploadProvider>
      <main className="upload">
        <WindowNav />
        <UploadWindowView />
      </main>
    </UploadProvider>
  )
}
