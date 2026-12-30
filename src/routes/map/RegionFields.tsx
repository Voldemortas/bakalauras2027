import type {SubmitEvent} from 'react'
import type {MapRegion} from './mapDraft.ts'
import {renderMarkup} from './markup.tsx'
import type {LegendValue, PaintedRegions} from './useMapDraft.tsx'

export const regionTitle = ({code, name}: MapRegion) => `${code} · ${name}`

export function RegionQuery({
  label,
  placeholder,
  query,
  onChange,
  onSearch,
}: {
  label: string
  placeholder: string
  query: string
  onChange: (query: string) => void
  onSearch: () => void
}) {
  const submit = (event: SubmitEvent) => {
    event.preventDefault()
    onSearch()
  }

  return (
    <form role="search" onSubmit={submit}>
      <input
        className="input region-search__input"
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={query}
        onChange={(e) => onChange(e.target.value)}
      />
    </form>
  )
}

export function RegionValues({
  title,
  regionIds,
  legends,
  painted,
  hiddenIds,
  onToggle,
}: {
  title: string
  regionIds: string[]
  legends: LegendValue[]
  painted: PaintedRegions
  hiddenIds: string[]
  onToggle: (regionIds: string[], valueId: string, on: boolean) => void
}) {
  return (
    <fieldset className="region-search__values">
      <legend className="map-label">{title}</legend>
      {legends.map((value, position) => {
        const count = regionIds.filter((id) =>
          painted[id]?.includes(value.id)
        ).length
        const isOnAll = count === regionIds.length
        const isPartial = count > 0 && !isOnAll
        return (
          <label key={value.id} className="region-search__value">
            <input
              className="map-checkbox"
              type="checkbox"
              ref={(input) => {
                if (input) input.indeterminate = isPartial
              }}
              checked={isOnAll}
              disabled={hiddenIds.includes(value.id)}
              onChange={(e) => {
                e.target.indeterminate = isPartial
                onToggle(regionIds, value.id, e.target.checked)
              }}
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
        )
      })}
    </fieldset>
  )
}
