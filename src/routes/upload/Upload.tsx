import {UploadProvider, useUpload, type UploadWindow} from './useUpload.tsx'

type WindowOption = {
  id: UploadWindow
  label: string
}

const windows: WindowOption[] = [
  {id: 'upload-adjust', label: 'Upload & Map Adjustment'},
  {id: 'name-legend', label: 'Name & Legend'},
  {id: 'painting', label: 'Painting'},
  {id: 'preview', label: 'Preview'},
]

function WindowNav() {
  const {currentWindow, setCurrentWindow} = useUpload()
  const currentIndex = windows.findIndex(
    (window) => window.id === currentWindow
  )

  return (
    <nav aria-label="Upload steps">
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
          Back
        </button>
        <button
          type="button"
          onClick={() => {
            const next = windows[currentIndex + 1]
            if (next) setCurrentWindow(next.id)
          }}
          disabled={currentIndex >= windows.length - 1}
        >
          Next
        </button>
      </div>
    </nav>
  )
}

function WindowContent() {
  const {currentWindow} = useUpload()

  switch (currentWindow) {
    case 'upload-adjust':
      return <>UPLOAD & MAP ADJUSTMENT</>
    case 'name-legend':
      return <>NAME & LEGEND</>
    case 'painting':
      return <>PAINTING</>
    case 'preview':
      return <>PREVIEW</>
  }
}

export default function Upload() {
  return (
    <UploadProvider>
      <h1>Upload</h1>
      <WindowNav />
      <WindowContent />
    </UploadProvider>
  )
}
