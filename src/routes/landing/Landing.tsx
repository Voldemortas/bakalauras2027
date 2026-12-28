import {useState} from 'react'
import {MapViewer} from 'src/routes/map/MapView.tsx'
import {renderMarkup} from 'src/routes/map/markup.tsx'
import type {BrowsedMap} from './getLandingParams.ts'
import {searchMaps} from './mapSearch.ts'
import {useMapData} from './useMapData.ts'

const PLURALS = new Intl.PluralRules('lt')

const plural = (count: number, one: string, few: string, other: string) => {
  const rule = PLURALS.select(count)
  if (rule === 'one') return one
  return rule === 'few' ? few : other
}

const meta = ({paintedCount, regionCount, legends}: BrowsedMap) =>
  [
    `${paintedCount} / ${regionCount} ${plural(regionCount, 'kalbinis punktas', 'kalbiniai punktai', 'kalbinių punktų')}`,
    `${legends.length} legendos ${plural(legends.length, 'kategorija', 'kategorijos', 'kategorijų')}`,
  ].join(' · ')

const basesOf = (maps: BrowsedMap[]) =>
  Array.from(new Map(maps.map((map) => [map.baseId, map.baseName]))).sort(
    ([, a], [, b]) => a.localeCompare(b, 'lt')
  )

export default function Landing({maps}: {maps: BrowsedMap[]}) {
  const [query, setQuery] = useState('')
  const [baseId, setBaseId] = useState('')
  const [selectedId, setSelectedId] = useState(maps[0]?.id)
  const {data, retry} = useMapData(selectedId)
  const shown = searchMaps(maps, query, baseId)

  const select = (id: string) => {
    if (id === selectedId && data && !data.record) retry()
    setSelectedId(id)
  }

  const view = () => {
    if (!selectedId) return null
    if (!data) return <p className="map-browser__status">Įkeliama…</p>
    if (!data.record) {
      return (
        <p className="error-message" role="alert">
          Nepavyko įkelti žemėlapio.
        </p>
      )
    }
    return <MapViewer {...data.record} key={data.id} />
  }

  return (
    <main className="map-browser">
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
          onChange={(event) => setBaseId(event.target.value)}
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
                    aria-current={map.id === selectedId || undefined}
                    onClick={() => select(map.id)}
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
        <div className="map-browser__pane">{view()}</div>
      </div>
    </main>
  )
}
