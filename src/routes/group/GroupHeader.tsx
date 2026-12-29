import {Fragment} from 'react'
import {renderMarkup} from 'src/routes/map/markup.tsx'
import type {GroupMap} from './getGroupParams.ts'
import {MAX_GROUP_MAPS} from './groupCombos.ts'

export function GroupHeader({maps}: {maps: GroupMap[]}) {
  const isCrowded = maps.length > MAX_GROUP_MAPS
  const codes = isCrowded
    ? []
    : [...new Set(maps.map(({mapCode}) => mapCode).filter(Boolean))]

  return (
    <header>
      {codes.length ? (
        <p className="map-viewer__breadcrumb">
          <span className="map-viewer__code">{codes.join(' · ')}</span>
        </p>
      ) : null}
      <h1 className="heading map-viewer__title">
        {isCrowded
          ? `Persidengia žemėlapių: ${maps.length}`
          : maps.map((map, index) => (
              <Fragment key={map.id}>
                {index ? ' + ' : null}
                {renderMarkup(map.name)}
              </Fragment>
            ))}
      </h1>
    </header>
  )
}
