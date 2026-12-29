import {renderMarkup} from 'src/routes/map/markup.tsx'
import type {GroupMap} from './getGroupParams.ts'
import {EMPTY_SET} from './groupCombos.ts'

export function PointValues({
  maps,
  region,
}: {
  maps: GroupMap[]
  region: string
}) {
  return maps.map((map) => {
    const own = map.legends.filter(({regions}) => regions.includes(region))
    return (
      <div className="group-viewer__map" key={map.id}>
        <p className="group-viewer__point-map">{renderMarkup(map.name)}</p>
        <ul className="map-viewer__list">
          {own.map((legend) => (
            <li className="map-viewer__value" key={legend.id}>
              {renderMarkup(legend.label)}
            </li>
          ))}
          {own.length ? null : (
            <li className="map-viewer__value">{EMPTY_SET}</li>
          )}
        </ul>
      </div>
    )
  })
}
