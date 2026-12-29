import type {GroupRecord} from './getGroupParams.ts'
import {GroupViewer} from './GroupViewer.tsx'

export default function GroupView(record: GroupRecord) {
  return (
    <main className="container">
      <GroupViewer {...record} />
    </main>
  )
}
