import {useEffect} from 'react'
import {pageTitle} from 'src/routes/common/pageTitle.ts'
import type {MapBase, MapRecord} from './mapDraft.ts'
import {plainText} from './markup.tsx'
import {MapWizard} from './MapNew.tsx'
import {MapDraftProvider, useMapDraft} from './useMapDraft.tsx'

function EditWizard() {
  const {savedName} = useMapDraft()
  useEffect(() => {
    document.title = pageTitle(plainText(savedName))
  }, [savedName])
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
