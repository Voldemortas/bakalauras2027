import type {MapBase, MapRecord} from './mapDraft.ts'
import {MapWizard} from './MapNew.tsx'
import {MapDraftProvider} from './useMapDraft.tsx'

export default function MapEdit({
  base,
  ...record
}: MapRecord & {base: MapBase}) {
  return (
    <MapDraftProvider bases={[base]} record={record}>
      <MapWizard title={`Redaguojama: ${record.map.name}`} />
    </MapDraftProvider>
  )
}
