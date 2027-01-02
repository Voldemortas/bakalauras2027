import type {RegionRecord} from './getGroupParams.ts'
import {RegionViewer} from './RegionViewer.tsx'

export default function RegionEmbedded({base, maps, region}: RegionRecord) {
  return (
    <main className="map-embedded">
      <div className="map-viewer">
        <RegionViewer base={base} maps={maps} region={region} isEmbedded />
      </div>
    </main>
  )
}
