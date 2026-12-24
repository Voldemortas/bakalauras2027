import {NameLegendWindow} from './NameLegendWindow.tsx'
import {PaintingWindow} from './PaintingWindow.tsx'
import {PreviewWindow} from './PreviewWindow.tsx'
import {UploadAdjustWindow} from './UploadAdjustWindow.tsx'
import {UploadProvider, useUpload, type UploadWindow} from './useUpload.tsx'

type WindowOption = {
  id: UploadWindow
  label: string
}

const WINDOWS: WindowOption[] = [
  {id: 'upload-adjust', label: 'Įkėlimas ir derinimas'},
  {id: 'name-legend', label: 'Pavadinimas ir legenda'},
  {id: 'painting', label: 'Dažymas'},
  {id: 'preview', label: 'Peržiūra'},
]

function WindowNav() {
  const {currentWindow, setCurrentWindow} = useUpload()
  const currentIndex = WINDOWS.findIndex(
    (window) => window.id === currentWindow
  )

  return (
    <nav className="upload__nav" aria-label="Žingsniai">
      <ul className="upload__steps">
        {WINDOWS.map((window, index) => (
          <li key={window.id}>
            <button
              className="upload-button"
              type="button"
              onClick={() => setCurrentWindow(window.id)}
              aria-current={window.id === currentWindow ? 'step' : undefined}
            >
              {index + 1}. {window.label}
            </button>
          </li>
        ))}
      </ul>
      <div className="upload__pager">
        <button
          className="upload-button"
          type="button"
          onClick={() => {
            const prev = WINDOWS[currentIndex - 1]
            if (prev) setCurrentWindow(prev.id)
          }}
          disabled={currentIndex <= 0}
        >
          Atgal
        </button>
        <button
          className="upload-button upload-button--primary"
          type="button"
          onClick={() => {
            const next = WINDOWS[currentIndex + 1]
            if (next) setCurrentWindow(next.id)
          }}
          disabled={currentIndex >= WINDOWS.length - 1}
        >
          Pirmyn
        </button>
      </div>
    </nav>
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
        <div className="upload__bar">
          <h1 className="upload__title">Įkėlimas</h1>
          <WindowNav />
        </div>
        <UploadWindowView />
      </main>
    </UploadProvider>
  )
}
