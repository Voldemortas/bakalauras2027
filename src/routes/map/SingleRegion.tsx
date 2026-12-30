import {useState} from 'react'
import type {MapRegion} from './mapDraft.ts'
import {RegionQuery, regionTitle, RegionValues} from './RegionFields.tsx'
import {searchRegions} from './regionSearch.ts'
import type {LegendValue, PaintedRegions} from './useMapDraft.tsx'

export function SingleRegion({
  regions,
  legends,
  painted,
  hiddenIds,
  selectedId,
  onSelect,
  onToggle,
}: {
  regions: MapRegion[]
  legends: LegendValue[]
  painted: PaintedRegions
  hiddenIds: string[]
  selectedId: string
  onSelect: (regionId: string) => void
  onToggle: (regionIds: string[], valueId: string, on: boolean) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<MapRegion[] | null>(null)
  const index = regions.findIndex(({id}) => id === selectedId)
  const region = regions[index]

  const select = (regionId: string) => {
    setResults(null)
    onSelect(regionId)
  }

  return (
    <>
      <RegionQuery
        label="Regiono numeris arba pavadinimas"
        placeholder="Ieškoti pagal nr. arba pavadinimą (Enter)…"
        query={query}
        onChange={(next) => {
          setQuery(next)
          setResults(null)
        }}
        onSearch={() =>
          setResults(query.trim() ? searchRegions(regions, query) : null)
        }
      />
      {results?.length === 0 ? (
        <p className="map-text" role="status">
          Regionų nerasta.
        </p>
      ) : null}
      {results?.length ? (
        <ul className="region-search__results">
          {results.map((result) => (
            <li key={result.id}>
              <button
                className="button region-search__result"
                type="button"
                onClick={() => select(result.id)}
              >
                {regionTitle(result)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {region ? (
        <>
          <div className="region-search__selected">
            <div className="region-search__current">
              <span className="map-label">Pasirinktas regionas</span>
              <span className="region-search__name" aria-live="polite">
                {regionTitle(region)}
              </span>
            </div>
            <button
              className="button"
              type="button"
              disabled={index === 0}
              onClick={() => select(regions[index - 1]!.id)}
            >
              ‹ Ankst.
            </button>
            <button
              className="button"
              type="button"
              disabled={index === regions.length - 1}
              onClick={() => select(regions[index + 1]!.id)}
            >
              Kitas ›
            </button>
          </div>
          <RegionValues
            title="Legendos reikšmės šiame regione"
            regionIds={[region.id]}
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
