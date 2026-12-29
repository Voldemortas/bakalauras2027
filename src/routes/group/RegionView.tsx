import type {RegionRecord} from './getGroupParams.ts'
import {RegionViewer} from './RegionViewer.tsx'

export default function RegionView({base, maps, region}: RegionRecord) {
  return (
    <main className="container">
      <RegionViewer base={base} maps={maps} region={region} />
    </main>
  )
}
