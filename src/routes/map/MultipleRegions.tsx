import {useState} from 'react'
import type {MapRegion} from './mapDraft.ts'
import {RegionQuery, regionTitle, RegionValues} from './RegionFields.tsx'
import {searchTerms} from './regionSearch.ts'
import type {LegendValue, PaintedRegions} from './useMapDraft.tsx'

export function MultipleRegions({
  regions,
  legends,
  painted,
  hiddenIds,
  pickedIds,
  onPick,
  onToggle,
}: {
  regions: MapRegion[]
  legends: LegendValue[]
  painted: PaintedRegions
  hiddenIds: string[]
  pickedIds: string[]
  onPick: (regionIds: string[]) => void
  onToggle: (regionIds: string[], valueId: string, on: boolean) => void
}) {
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState<ReturnType<typeof searchTerms> | null>(
    null
  )
  const picked = regions.filter(({id}) => pickedIds.includes(id))
  const ids = picked.map(({id}) => id)

  const pick = (regionId: string, on: boolean) =>
    onPick(on ? [...ids, regionId] : ids.filter((id) => id !== regionId))

  return (
    <>
      <RegionQuery
        label="Regionų numeriai arba pavadinimai"
        placeholder="Keli nr. ar pavadinimai per „,“ arba „;“ (Enter)…"
        query={query}
        onChange={(next) => {
          setQuery(next)
          setSearch(null)
        }}
        onSearch={() => setSearch(searchTerms(regions, query))}
      />
      {search?.missing.length ? (
        <p className="map-text" role="status">
          Nerasta: {search.missing.join(', ')}
        </p>
      ) : null}
      {search?.found.length ? (
        <button
          className="button"
          type="button"
          disabled={search.found.every(({id}) => ids.includes(id))}
          onClick={() =>
            onPick([...new Set([...ids, ...search.found.map(({id}) => id)])])
          }
        >
          Pažymėti visus rastus ({search.found.length})
        </button>
      ) : null}
      {search?.found.length ? (
        <ul className="region-search__results">
          {search.found.map((region) => (
            <li key={region.id}>
              <label className="region-search__value region-search__result">
                <input
                  className="map-checkbox"
                  type="checkbox"
                  checked={ids.includes(region.id)}
                  onChange={(e) => pick(region.id, e.target.checked)}
                />
                {regionTitle(region)}
              </label>
            </li>
          ))}
        </ul>
      ) : null}
      {picked.length ? (
        <>
          <div className="region-search__header">
            <span className="map-label" role="status">
              Pasirinkta regionų: {picked.length}
            </span>
            <button className="button" type="button" onClick={() => onPick([])}>
              Atžymėti visus
            </button>
          </div>
          <ul className="region-search__picked">
            {picked.map((region) => (
              <li key={region.id}>
                <button
                  className="button region-search__picked-item"
                  type="button"
                  aria-label={`Pašalinti ${regionTitle(region)}`}
                  onClick={() => pick(region.id, false)}
                >
                  {regionTitle(region)} ×
                </button>
              </li>
            ))}
          </ul>
          <RegionValues
            title="Legendos reikšmės pasirinktuose regionuose"
            regionIds={ids}
            legends={legends}
            painted={painted}
            hiddenIds={hiddenIds}
            onToggle={onToggle}
          />
        </>
      ) : null}
    </>
  )
}
