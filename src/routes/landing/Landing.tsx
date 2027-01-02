import {useEffect, useState} from 'react'
import {writeAddress} from 'src/routes/common/address.ts'
import {pageTitle} from 'src/routes/common/pageTitle.ts'
import {regionPath} from 'src/routes/common/regionPath.ts'
import {useJson} from 'src/routes/common/useJson.ts'
import type {MapViewRecord} from 'src/routes/map/getMapViewParams.ts'
import {plainText} from 'src/routes/map/markup.tsx'
import {MapViewer} from 'src/routes/map/MapView.tsx'
import type {LandingRecord} from './getLandingParams.ts'
import {MapBrowser} from './MapBrowser.tsx'
import {openingMap} from './openingMap.ts'

export default function Landing({
  maps,
  canEdit,
  defaultBaseId,
  mapId,
  region: linkedRegion,
}: LandingRecord & {mapId?: string; region?: string}) {
  const [pickedId, setPickedId] = useState(mapId)
  const defaultMap = defaultBaseId ? openingMap(maps, defaultBaseId) : undefined
  const selectedId = pickedId ?? (defaultMap ?? maps[0])?.id
  const selectedMap = maps.find(({id}) => id === selectedId)
  const selection = useState<string | null>(linkedRegion ?? null)
  const [region, setRegion] = selection
  const photoValue = useState(0)
  useEffect(() => {
    const isShared = pickedId !== undefined || region !== null
    writeAddress(isShared ? regionPath(`/map/${selectedId}`, region) : '/')
    if (isShared) document.title = pageTitle(plainText(selectedMap!.name))
  }, [pickedId, selectedId, selectedMap, region])
  const {result, retry} = useJson<MapViewRecord>(
    selectedId && `/map/${selectedId}/json`
  )

  const select = (id: string) => {
    if (id === selectedId && result && !result.data) retry()
    if (id !== selectedId) setRegion(null)
    setPickedId(id)
  }

  const selectBase = (baseId: string) => {
    const opening = openingMap(maps, baseId)
    if (opening) select(opening.id)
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
    const {author, editedAt, isPublished} = selectedMap!
    return (
      <MapViewer
        {...result.data}
        details={{author, editedAt, isPublished, canEdit}}
        selection={selection}
        photoValue={photoValue}
        key={selectedId}
      />
    )
  }

  return (
    <MapBrowser
      maps={maps}
      initialBaseId={selectedMap?.baseId}
      isLinked={mapId !== undefined}
      isFilling
      showsDefaults
      stateOf={(id) => ({'aria-current': id === selectedId || undefined})}
      onPick={select}
      onPickBase={selectBase}
    >
      {view()}
    </MapBrowser>
  )
}
