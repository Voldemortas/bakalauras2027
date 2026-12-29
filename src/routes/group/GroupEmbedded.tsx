import type {GroupRecord} from './getGroupParams.ts'
import {GroupViewer} from './GroupViewer.tsx'

export default function GroupEmbedded(record: GroupRecord) {
  return (
    <main className="map-embedded">
      <GroupViewer {...record} isEmbedded />
    </main>
  )
}
