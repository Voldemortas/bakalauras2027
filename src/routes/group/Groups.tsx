import {useState} from 'react'
import {useJson} from 'src/routes/common/useJson.ts'
import type {BrowsedMap} from 'src/routes/landing/getLandingParams.ts'
import {MapBrowser} from 'src/routes/landing/MapBrowser.tsx'
import type {Group, GroupRecord} from './getGroupParams.ts'
import {MAX_GROUP_MAPS} from './groupCombos.ts'
import {GroupViewer} from './GroupViewer.tsx'
import {RegionViewer} from './RegionViewer.tsx'

const MODES = [
  {isRegion: false, label: 'Deriniai'},
  {isRegion: true, label: 'Panašumas'},
]

export default function Groups({maps}: {maps: BrowsedMap[]}) {
  const [selected, setSelected] = useState<string[]>([])
  const [isRegionView, setRegionView] = useState(false)
  const selection = useState<string | null>(null)
  const [, setRegion] = selection
  const baseId = maps.find(({id}) => id === selected[0])?.baseId
  const isTooMany = !isRegionView && selected.length > MAX_GROUP_MAPS
  const path = isRegionView ? '' : '/all'
  const url =
    selected.length && !isTooMany
      ? `/group/${selected.join()}${path}/data.json`
      : undefined
  const {result} = useJson<Group | GroupRecord>(url)

  const toggle = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((other) => other !== id)
      : [...selected, id]
    setSelected(next)
    if (!next.length) setRegion(null)
  }

  const view = () => {
    if (isTooMany) {
      return (
        <p className="map-browser__status">
          Galima pasirinkti daugiausia {MAX_GROUP_MAPS} žemėlapius. Panašumo
          rodinys žemėlapių skaičiaus neriboja.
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
          Nepavyko įkelti persidengimo.
          {isRegionView ? null : ' Pabandyk pasirinkti mažiau žemėlapių.'}
        </p>
      )
    }
    if (isRegionView) {
      return <RegionViewer {...result.data} selection={selection} key={url} />
    }
    return (
      <GroupViewer
        {...(result.data as GroupRecord)}
        selection={selection}
        key={url}
      />
    )
  }

  return (
    <MapBrowser
      maps={maps}
      lockedBaseId={baseId}
      stateOf={(id) => ({'aria-pressed': selected.includes(id)})}
      onPick={toggle}
    >
      <div className="map-viewer__modes group-viewer__modes">
        {MODES.map((mode) => (
          <button
            className="map-viewer__mode"
            type="button"
            aria-pressed={isRegionView === mode.isRegion}
            onClick={() => setRegionView(mode.isRegion)}
            key={mode.label}
          >
            {mode.label}
          </button>
        ))}
      </div>
      {view()}
    </MapBrowser>
  )
}
