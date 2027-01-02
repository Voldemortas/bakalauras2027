import {useEffect, useState} from 'react'
import {writeAddress} from 'src/routes/common/address.ts'
import {pageTitle} from 'src/routes/common/pageTitle.ts'
import {regionPath} from 'src/routes/common/regionPath.ts'
import {useHashTab} from 'src/routes/common/useHashTab.ts'
import {useJson} from 'src/routes/common/useJson.ts'
import {MapBrowser} from 'src/routes/landing/MapBrowser.tsx'
import type {GroupMode, GroupPageRecord} from './getGroupPageParams.ts'
import type {Group, GroupRecord} from './getGroupParams.ts'
import {MAX_GROUP_MAPS} from './groupCombos.ts'
import {groupTitle} from './groupTitle.ts'
import {GroupHeader} from './GroupHeader.tsx'
import {comboShare, similarityShare} from './groupShare.ts'
import {GroupViewer} from './GroupViewer.tsx'
import {RegionViewer} from './RegionViewer.tsx'

const MODES: {id: GroupMode; label: string}[] = [
  {id: 'combos', label: 'Deriniai'},
  {id: 'similarity', label: 'Panašumas'},
]

export default function Groups({
  maps,
  selectedIds = [],
  mode: linkedMode,
  region: linkedRegion,
  defaultBaseId,
}: GroupPageRecord) {
  const [selected, setSelected] = useState(selectedIds)
  const [isLinked] = useState(selectedIds.length > 0)
  const [currentMode, setMode] = useState<GroupMode>(
    () =>
      linkedMode ??
      MODES.find(({id}) => `#${id}` === window.location.hash)?.id ??
      'combos'
  )
  useHashTab(
    currentMode,
    MODES.map(({id}) => id),
    setMode,
    !selected.length
  )
  const isRegionView = currentMode === 'similarity'
  const selection = useState<string | null>(linkedRegion ?? null)
  const [region, setRegion] = selection
  const photoValue = useState(0)
  const baseId = maps.find(({id}) => id === selected[0])?.baseId
  const isTooMany = !isRegionView && selected.length > MAX_GROUP_MAPS
  const path = `/${isRegionView ? 'similarity' : 'overlay'}/${selected.join()}`
  const url = selected.length && !isTooMany ? `${path}/json` : undefined
  const {result} = useJson<Group | GroupRecord>(url)

  useEffect(() => {
    writeAddress(
      selected.length ? regionPath(path, region) : `/group#${currentMode}`
    )
    const chosen = selected.map((id) => maps.find((map) => map.id === id)!)
    document.title = pageTitle(
      selected.length ? groupTitle(chosen) : 'Persidengimai'
    )
  }, [maps, selected, currentMode, path, region])

  const toggle = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((other) => other !== id)
      : [...selected, id]
    setSelected(next)
    if (!next.length) setRegion(null)
  }

  const modes = (
    <div className="map-viewer__modes group-viewer__modes">
      {MODES.map((mode) => (
        <button
          className="map-viewer__mode"
          type="button"
          aria-pressed={currentMode === mode.id}
          onClick={() => setMode(mode.id)}
          key={mode.id}
        >
          {mode.label}
        </button>
      ))}
    </div>
  )
  const chosen = selected.map((id) => maps.find((map) => map.id === id)!)
  const isShareable = url !== undefined && !(result && !result.data)
  const share = () => {
    if (!isShareable) return {}
    return isRegionView
      ? similarityShare(selected, region, result?.data as Group | undefined)
      : comboShare(selected, region)
  }

  const body = () => {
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
      return (
        <RegionViewer
          {...result.data}
          selection={selection}
          photoValue={photoValue}
          key={url}
        />
      )
    }
    return (
      <GroupViewer
        {...(result.data as GroupRecord)}
        selection={selection}
        photoValue={photoValue}
        key={url}
      />
    )
  }

  return (
    <MapBrowser
      maps={maps}
      initialBaseId={baseId ?? defaultBaseId}
      lockedBaseId={baseId}
      isLinked={isLinked}
      stateOf={(id) => ({'aria-pressed': selected.includes(id)})}
      onPick={toggle}
      isFilling
    >
      <div className="map-viewer">
        <div className="map-viewer__main">
          <GroupHeader
            {...share()}
            maps={chosen}
            onRemove={toggle}
            onClear={() => {
              setSelected([])
              setRegion(null)
            }}
          >
            {modes}
          </GroupHeader>
          {body()}
        </div>
      </div>
    </MapBrowser>
  )
}
