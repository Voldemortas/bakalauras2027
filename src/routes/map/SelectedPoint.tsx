import type {ReactNode} from 'react'
import type {MapBase} from './mapDraft.ts'

type SelectedPointProps = {
  region: MapBase['regions'][number] | undefined
  onDeselect: () => void
  marker?: ReactNode
  children: ReactNode
}

export function SelectedPoint({
  region,
  onDeselect,
  marker,
  children,
}: SelectedPointProps) {
  return (
    <section className="map-viewer__panel map-viewer__point">
      <div className="map-viewer__point-header">
        <h2 className="map-viewer__caption">Pasirinktas punktas</h2>
        {region ? (
          <span className="map-viewer__point-code">{region.code}</span>
        ) : null}
      </div>
      {region ? (
        <>
          <p className="subheading map-viewer__point-name">
            {marker}
            {region.name}
          </p>
          {children}
          <button
            className="button map-viewer__deselect"
            type="button"
            onClick={onDeselect}
          >
            Atžymėti
          </button>
        </>
      ) : (
        <p className="map-viewer__hint">Spustelk punktą žemėlapyje.</p>
      )}
    </section>
  )
}
