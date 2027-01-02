import {useState, type ReactNode} from 'react'
import {Icon} from 'src/routes/common/Icon.tsx'
import {plural} from 'src/routes/common/plural.ts'
import {renderMarkup} from 'src/routes/map/markup.tsx'
import {BaseFilter} from './BaseFilter.tsx'
import type {BrowsedMap} from './getLandingParams.ts'
import {searchMaps} from './mapSearch.ts'
import {TagFilter} from './TagFilter.tsx'

const SEARCH =
  'M10 3a7 7 0 0 1 5.6 11.2l5.6 5.6-1.4 1.4-5.6-5.6A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z'

type MapBrowserProps = {
  maps: BrowsedMap[]
  initialBaseId?: string | null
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
  initialBaseId,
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
  const [chosenBaseId, setBaseId] = useState(initialBaseId)
  const [tags, setTags] = useState<string[]>([])
  const wantedBaseId = lockedBaseId ?? chosenBaseId
  const baseId = maps.some((map) => map.baseId === wantedBaseId)
    ? wantedBaseId!
    : (maps[0]?.baseId ?? '')
  const baseMaps = maps.filter((map) => map.baseId === baseId)
  const shown = searchMaps(maps, query, baseId, tags)
  const className = [
    'map-browser',
    isLinked && 'map-browser--linked',
    isFilling && 'map-browser--filling',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <main className={className}>
      <div className="map-browser__body">
        <section
          className="map-browser__rail"
          aria-label="Suskaitmeninti žemėlapiai"
        >
          <div className="map-browser__filters">
            <div className="map-browser__search-field">
              <Icon path={SEARCH} />
              <input
                className="input map-browser__search"
                type="search"
                aria-label="Žemėlapių paieška"
                placeholder="Pavadinimas, kodas, žyma…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <div className="map-browser__menus">
              <BaseFilter
                maps={maps}
                baseId={baseId}
                isLocked={lockedBaseId !== undefined}
                onPick={(id) => {
                  setBaseId(id)
                  onPickBase?.(id)
                }}
              />
              <TagFilter
                maps={maps}
                baseId={baseId}
                checked={tags}
                onChange={setTags}
              />
            </div>
          </div>
          <p className="map-browser__shown" aria-live="polite">
            Rodoma {shown.length} iš {baseMaps.length}{' '}
            {plural(baseMaps.length, 'žemėlapio', 'žemėlapių', 'žemėlapių')}
          </p>
          {shown.length ? (
            <ul className="map-browser__list">
              {shown.map((map) => {
                const isBadged = showsDefaults && map.isDefault
                return (
                  <li key={map.id}>
                    <button
                      className="map-browser__card"
                      type="button"
                      {...stateOf(map.id)}
                      onClick={() => onPick(map.id)}
                    >
                      {map.mapCode || isBadged ? (
                        <span className="map-browser__heading">
                          <span className="map-browser__code">
                            {map.mapCode}
                          </span>
                          {isBadged ? (
                            <span className="map-browser__default default-badge">
                              Numatytasis
                            </span>
                          ) : null}
                        </span>
                      ) : null}
                      <span className="map-browser__name">
                        {renderMarkup(map.name)}
                      </span>
                    </button>
                  </li>
                )
              })}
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
