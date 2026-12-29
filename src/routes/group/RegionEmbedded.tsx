import type {RegionRecord} from './getGroupParams.ts'
import {RegionViewer} from './RegionViewer.tsx'

export default function RegionEmbedded({base, maps, region}: RegionRecord) {
  return (
    <main className="map-embedded">
      <RegionViewer base={base} maps={maps} region={region} isEmbedded />
    </main>
  )
}
