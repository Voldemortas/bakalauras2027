import type {ComponentProps} from 'react'
import {MultipleRegions} from './MultipleRegions.tsx'
import {SingleRegion} from './SingleRegion.tsx'

type RegionSearchProps = ComponentProps<typeof SingleRegion> &
  ComponentProps<typeof MultipleRegions> & {
    isMultiple: boolean
    onMultipleChange: (isMultiple: boolean) => void
  }

export function RegionSearch({
  isMultiple,
  onMultipleChange,
  ...props
}: RegionSearchProps) {
  const tab = (target: boolean, label: string) => (
    <button
      className="button"
      type="button"
      aria-pressed={isMultiple === target}
      onClick={() => onMultipleChange(target)}
    >
      {label}
    </button>
  )

  return (
    <aside className="map-card region-search" aria-label="Rankinis redagavimas">
      <div className="region-search__header">
        <h3 className="heading">Rankinis redagavimas</h3>
        <span className="region-search__count">
          {props.regions.length} reg.
        </span>
      </div>
      <div className="region-search__tabs">
        {tab(false, 'Vienas regionas')}
        {tab(true, 'Daug regionų')}
      </div>
      {isMultiple ? (
        <MultipleRegions {...props} />
      ) : (
        <SingleRegion {...props} />
      )}
    </aside>
  )
}
