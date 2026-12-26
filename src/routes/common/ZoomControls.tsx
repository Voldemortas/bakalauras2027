import type {useZoom} from './useZoom.ts'

export function ZoomControls({
  zoom,
  canZoomIn,
  canZoomOut,
  zoomIn,
  zoomOut,
  resetZoom,
}: Omit<ReturnType<typeof useZoom>, 'viewportRef'>) {
  return (
    <div className="zoom">
      <button
        className="zoom__button"
        type="button"
        aria-label="Tolinti"
        onClick={zoomOut}
        disabled={!canZoomOut}
      >
        -
      </button>
      <button
        className="zoom__button"
        type="button"
        aria-label="Atstatyti mastelį"
        onClick={resetZoom}
      >
        100%
      </button>
      <button
        className="zoom__button"
        type="button"
        aria-label="Artinti"
        onClick={zoomIn}
        disabled={!canZoomIn}
      >
        +
      </button>
      <span className="zoom__value">{Math.round(zoom * 100)}%</span>
    </div>
  )
}
