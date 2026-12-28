import type {MapBase, MapRecord} from './mapDraft.ts'
import {MapWizard} from './MapNew.tsx'
import {MapDraftProvider, useMapDraft} from './useMapDraft.tsx'

function EditWizard() {
  const {savedName} = useMapDraft()
  return <MapWizard title={`Redaguojama: ${savedName}`} />
}

export default function MapEdit({
  base,
  tagHints,
  ...record
}: MapRecord & {base: MapBase; tagHints: string[]}) {
  return (
    <MapDraftProvider bases={[base]} record={record} tagHints={tagHints}>
      <EditWizard />
    </MapDraftProvider>
  )
}
