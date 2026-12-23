import {UploadAdjustWindow} from './UploadAdjustWindow.tsx'
import {UploadProvider, useUpload, type UploadWindow} from './useUpload.tsx'

type WindowOption = {
  id: UploadWindow
  label: string
}

const windows: WindowOption[] = [
  {id: 'upload-adjust', label: 'Įkėlimas ir derinimas'},
  {id: 'name-legend', label: 'Pavadinimas ir legenda'},
  {id: 'painting', label: 'Dažymas'},
  {id: 'preview', label: 'Peržiūra'},
]

function WindowNav() {
  const {currentWindow, setCurrentWindow} = useUpload()
  const currentIndex = windows.findIndex(
    (window) => window.id === currentWindow
  )

  return (
    <nav aria-label="Žingsniai">
      <ul>
        {windows.map((window, index) => (
          <li key={window.id}>
            <button
              type="button"
              onClick={() => setCurrentWindow(window.id)}
              aria-current={window.id === currentWindow ? 'step' : undefined}
            >
              {index + 1}. {window.label}
            </button>
          </li>
        ))}
      </ul>
      <div>
        <button
          type="button"
          onClick={() => {
            const prev = windows[currentIndex - 1]
            if (prev) setCurrentWindow(prev.id)
          }}
          disabled={currentIndex <= 0}
        >
          Atgal
        </button>
        <button
          type="button"
          onClick={() => {
            const next = windows[currentIndex + 1]
            if (next) setCurrentWindow(next.id)
          }}
          disabled={currentIndex >= windows.length - 1}
        >
          Pirmyn
        </button>
      </div>
    </nav>
  )
}

function WindowContent() {
  const {currentWindow} = useUpload()

  switch (currentWindow) {
    case 'upload-adjust':
      return <UploadAdjustWindow />
    case 'name-legend':
      return <>PAVADINIMAS IR LEGENDA</>
    case 'painting':
      return <>DAŽYMAS</>
    case 'preview':
      return <>PERŽIŪRA</>
  }
}

export default function Upload() {
  return (
    <UploadProvider>
      <h1>Įkėlimas</h1>
      <WindowNav />
      <WindowContent />
    </UploadProvider>
  )
}
