import {MapDetails} from './MapDetails.tsx'
import {useMapDraft} from './useMapDraft.tsx'

export function SaveWindow() {
  const {base, draft, update, isSaving} = useMapDraft()
  const summary: [string, string | number][] = [
    ['Pavadinimas', draft.name.trim() || '–'],
    ['Pagrindas', base?.name ?? '–'],
    ['Legendos reikšmių', draft.legends.length],
    ['Nudažyta regionų', Object.keys(draft.painted).length],
  ]

  return (
    <section className="map-panel" aria-label="Išsaugojimas">
      <h2 className="heading">Išsaugojimas</h2>
      <MapDetails />
      <div className="map-card">
        <dl className="map-save__summary">
          {summary.map(([term, value]) => (
            <div className="map-save__row" key={term}>
              <dt className="map-save__term">{term}</dt>
              <dd className="map-save__value">{value}</dd>
            </div>
          ))}
        </dl>
        <label className="map-label">
          <input
            className="map-checkbox"
            type="checkbox"
            checked={draft.isPublished}
            disabled={isSaving}
            onChange={(e) => update({isPublished: e.target.checked})}
          />{' '}
          Paskelbtas
        </label>
      </div>
    </section>
  )
}
