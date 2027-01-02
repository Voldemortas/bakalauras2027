import {useState, type ReactNode} from 'react'
import {plural} from 'src/routes/common/plural.ts'
import {renderMarkup} from 'src/routes/map/markup.tsx'
import type {BrowsedMap} from './getLandingParams.ts'
import {searchMaps} from './mapSearch.ts'

const meta = ({paintedCount, regionCount, legends}: BrowsedMap) =>
  [
    `${paintedCount} / ${regionCount} ${plural(regionCount, 'kalbinis punktas', 'kalbiniai punktai', 'kalbinių punktų')}`,
    `${legends.length} legendos ${plural(legends.length, 'kategorija', 'kategorijos', 'kategorijų')}`,
  ].join(' · ')

const basesOf = (maps: BrowsedMap[]) =>
  Array.from(new Map(maps.map((map) => [map.baseId, map.baseName]))).sort(
    ([, a], [, b]) => a.localeCompare(b, 'lt')
  )

type MapBrowserProps = {
  maps: BrowsedMap[]
  lockedBaseId?: string
  isLinked?: boolean
  isFilling?: boolean
  showsDefaults?: boolean
  stateOf: (id: string) => {'aria-current'?: true; 'aria-pressed'?: boolean}
  onPick: (id: string) => void
  onPickBase?: (baseId: string) => void
  children: ReactNode
}

export function MapBrowser({
  maps,
  lockedBaseId,
  isLinked,
  isFilling,
  showsDefaults,
  stateOf,
  onPick,
  onPickBase,
  children,
}: MapBrowserProps) {
  const [query, setQuery] = useState('')
  const [chosenBaseId, setBaseId] = useState('')
  const baseId = lockedBaseId ?? chosenBaseId
  const shown = searchMaps(maps, query, baseId)
  const className = [
    'map-browser',
    isLinked && 'map-browser--linked',
    isFilling && 'map-browser--filling',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <main className={className}>
      <div className="map-browser__toolbar">
        <input
          className="input map-browser__search"
          type="search"
          aria-label="Žemėlapių paieška"
          placeholder="Filtruoti pagal pavadinimą, kodą, žymas, legendą…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          className="input map-browser__base"
          aria-label="Pagrindas"
          value={baseId}
          disabled={lockedBaseId !== undefined}
          onChange={(event) => {
            setBaseId(event.target.value)
            onPickBase?.(event.target.value)
          }}
        >
          <option value="">Visi pagrindai</option>
          {basesOf(maps).map(([id, name]) => (
            <option value={id} key={id}>
              {name}
            </option>
          ))}
        </select>
        <p className="map-browser__shown" aria-live="polite">
          Rodoma {shown.length} iš {maps.length}{' '}
          {plural(
            maps.length,
            'suskaitmeninto žemėlapio',
            'suskaitmenintų žemėlapių',
            'suskaitmenintų žemėlapių'
          )}
        </p>
      </div>
      <div className="map-browser__body">
        <section className="map-browser__rail">
          <div className="map-browser__rail-header">
            <h2 className="subheading">Suskaitmeninti žemėlapiai</h2>
            <span className="map-browser__total">{maps.length}</span>
          </div>
          {shown.length ? (
            <ul className="map-browser__list">
              {shown.map((map) => (
                <li key={map.id}>
                  <button
                    className="map-browser__card"
                    type="button"
                    {...stateOf(map.id)}
                    onClick={() => onPick(map.id)}
                  >
                    {map.mapCode || map.tags.length ? (
                      <span className="map-browser__breadcrumb">
                        {map.mapCode ? (
                          <span className="map-browser__code">
                            {map.mapCode}
                          </span>
                        ) : null}
                        {map.tags.length ? (
                          <span className="map-browser__tags">
                            {map.tags.join(' · ')}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                    <span className="map-browser__name">
                      {renderMarkup(map.name)}
                    </span>
                    {showsDefaults && map.isDefault ? (
                      <span className="map-browser__default default-badge">
                        Numatytasis
                      </span>
                    ) : null}
                    <span className="map-browser__meta">{meta(map)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="map-browser__status">
              {maps.length ? 'Nieko nerasta.' : 'Žemėlapių dar nėra.'}
            </p>
          )}
        </section>
        <div className="map-browser__pane">{children}</div>
      </div>
    </main>
  )
}
