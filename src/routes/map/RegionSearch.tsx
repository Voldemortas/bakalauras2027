import type {ComponentProps} from 'react'
import {plural} from 'src/routes/common/plural.ts'
import type {MapRegion} from './mapDraft.ts'
import {MultipleRegions} from './MultipleRegions.tsx'
import {SingleRegion} from './SingleRegion.tsx'

type RegionSearchProps = ComponentProps<typeof SingleRegion> &
  ComponentProps<typeof MultipleRegions> & {
    isMultiple: boolean
    onMultipleChange: (isMultiple: boolean) => void
    loopRegions?: MapRegion[]
  }

export function RegionSearch({
  isMultiple,
  onMultipleChange,
  loopRegions,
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
      {loopRegions ? (
        <p className="region-search__loop" role="status">
          Kilpa aktyvi →{' '}
          <strong>
            {loopRegions.length}{' '}
            {plural(loopRegions.length, 'regionas', 'regionai', 'regionų')}
          </strong>
          {loopRegions.length
            ? ` (${loopRegions.map(({code}) => code).join(', ')})`
            : null}
        </p>
      ) : null}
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
