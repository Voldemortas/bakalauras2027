import {useState, type SubmitEvent} from 'react'
import type {MapRegion} from './mapDraft.ts'
import {renderMarkup} from './markup.tsx'
import {searchRegions} from './regionSearch.ts'
import type {LegendValue} from './useMapDraft.tsx'

const regionTitle = ({code, name}: MapRegion) => `${code} · ${name}`

export function RegionSearch({
  regions,
  legends,
  values,
  selectedId,
  onSelect,
  onToggle,
}: {
  regions: MapRegion[]
  legends: LegendValue[]
  values: string[]
  selectedId: string
  onSelect: (regionId: string) => void
  onToggle: (valueId: string, on: boolean) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<MapRegion[] | null>(null)
  const index = regions.findIndex(({id}) => id === selectedId)
  const region = regions[index]

  const submit = (event: SubmitEvent) => {
    event.preventDefault()
    setResults(query.trim() ? searchRegions(regions, query) : null)
  }

  const step = (offset: number) => {
    setResults(null)
    onSelect(regions[index + offset]!.id)
  }

  return (
    <aside className="map-card region-search" aria-label="Rankinis redagavimas">
      <div className="region-search__header">
        <h3 className="heading">Rankinis redagavimas</h3>
        <span className="region-search__count">{regions.length} reg.</span>
      </div>
      <form role="search" onSubmit={submit}>
        <input
          className="input region-search__input"
          type="search"
          aria-label="Regiono numeris arba pavadinimas"
          placeholder="Ieškoti pagal nr. arba pavadinimą (Enter)…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setResults(null)
          }}
        />
      </form>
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
                className="region-search__result"
                type="button"
                onClick={() => {
                  setResults(null)
                  onSelect(result.id)
                }}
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
              onClick={() => step(-1)}
            >
              ‹ Ankst.
            </button>
            <button
              className="button"
              type="button"
              disabled={index === regions.length - 1}
              onClick={() => step(1)}
            >
              Kitas ›
            </button>
          </div>
          <fieldset className="region-search__values">
            <legend className="map-label">
              Legendos reikšmės šiame regione
            </legend>
            {legends.map((value, position) => (
              <label key={value.id} className="region-search__value">
                <input
                  className="map-checkbox"
                  type="checkbox"
                  checked={values.includes(value.id)}
                  onChange={(e) => onToggle(value.id, e.target.checked)}
                />
                <span
                  className="region-search__swatch"
                  style={{background: value.color}}
                />
                <span>
                  {value.label
                    ? renderMarkup(value.label)
                    : `Reikšmė ${position + 1}`}
                </span>
              </label>
            ))}
          </fieldset>
        </>
      ) : null}
    </aside>
  )
}
