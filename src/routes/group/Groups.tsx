import {useState} from 'react'
import {useJson} from 'src/routes/common/useJson.ts'
import type {BrowsedMap} from 'src/routes/landing/getLandingParams.ts'
import {MapBrowser} from 'src/routes/landing/MapBrowser.tsx'
import type {GroupRecord} from './getGroupParams.ts'
import {MAX_GROUP_MAPS} from './groupCombos.ts'
import {GroupViewer} from './GroupViewer.tsx'

export default function Groups({maps}: {maps: BrowsedMap[]}) {
  const [selected, setSelected] = useState<string[]>([])
  const baseId = maps.find(({id}) => id === selected[0])?.baseId
  const isTooMany = selected.length > MAX_GROUP_MAPS
  const url =
    selected.length && !isTooMany
      ? `/group/${selected.join()}/all/data.json`
      : undefined
  const {result} = useJson<GroupRecord>(url)

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((other) => other !== id)
        : [...current, id]
    )

  const view = () => {
    if (isTooMany) {
      return (
        <p className="map-browser__status">
          Galima pasirinkti daugiausia {MAX_GROUP_MAPS} žemėlapius.
        </p>
      )
    }
    if (!url) {
      return (
        <p className="map-browser__status">Pasirink bent vieną žemėlapį.</p>
      )
    }
    if (!result) return <p className="map-browser__status">Įkeliama…</p>
    if (!result.data) {
      return (
        <p className="error-message" role="alert">
          Nepavyko įkelti persidengimo. Pabandyk pasirinkti mažiau žemėlapių.
        </p>
      )
    }
    return <GroupViewer {...result.data} key={url} />
  }

  return (
    <MapBrowser
      maps={maps}
      lockedBaseId={baseId}
      stateOf={(id) => ({'aria-pressed': selected.includes(id)})}
      onPick={toggle}
    >
      {view()}
    </MapBrowser>
  )
}
