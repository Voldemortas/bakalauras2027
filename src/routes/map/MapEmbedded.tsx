import type {MapViewRecord} from './getMapViewParams.ts'
import {MapViewer} from './MapView.tsx'

export default function MapEmbedded(record: MapViewRecord) {
  return (
    <main className="map-embedded">
      <MapViewer {...record} isEmbedded />
    </main>
  )
}
