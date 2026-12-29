import {useState} from 'react'
import {useJson} from 'src/routes/common/useJson.ts'
import type {MapViewRecord} from 'src/routes/map/getMapViewParams.ts'
import {MapViewer} from 'src/routes/map/MapView.tsx'
import type {BrowsedMap} from './getLandingParams.ts'
import {MapBrowser} from './MapBrowser.tsx'

export default function Landing({maps}: {maps: BrowsedMap[]}) {
  const [selectedId, setSelectedId] = useState(maps[0]?.id)
  const {result, retry} = useJson<MapViewRecord>(
    selectedId && `/map/${selectedId}/data.json`
  )

  const select = (id: string) => {
    if (id === selectedId && result && !result.data) retry()
    setSelectedId(id)
  }

  const view = () => {
    if (!selectedId) return null
    if (!result) return <p className="map-browser__status">Įkeliama…</p>
    if (!result.data) {
      return (
        <p className="error-message" role="alert">
          Nepavyko įkelti žemėlapio.
        </p>
      )
    }
    return <MapViewer {...result.data} key={selectedId} />
  }

  return (
    <MapBrowser
      maps={maps}
      stateOf={(id) => ({'aria-current': id === selectedId || undefined})}
      onPick={select}
    >
      {view()}
    </MapBrowser>
  )
}
