import type {MapBase, MapRecord} from './mapDraft.ts'
import {MapWizard} from './MapNew.tsx'
import {MapDraftProvider} from './useMapDraft.tsx'

export default function MapEdit({
  base,
  tagHints,
  ...record
}: MapRecord & {base: MapBase; tagHints: string[]}) {
  return (
    <MapDraftProvider bases={[base]} record={record} tagHints={tagHints}>
      <MapWizard />
    </MapDraftProvider>
  )
}
