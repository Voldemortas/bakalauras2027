import {DeleteButton} from 'src/routes/common/DeleteButton.tsx'
import {Popup} from 'src/routes/common/Popup.tsx'
import type {MapPageRecord} from './getMapViewParams.ts'
import {plainText} from './markup.tsx'

export function MapActions({id, name}: {id: string; name: string}) {
  return (
    <Popup
      className="map-viewer__actions"
      toggleClassName="map-viewer__actions-toggle"
      toggle="⋮"
      label="Veiksmai"
    >
      <div className="map-viewer__menu" role="dialog" aria-label="Veiksmai">
        <a className="button" href={`/map/${id}/edit`}>
          Redaguoti
        </a>
        <a className="button" href={`/map/${id}/copy`}>
          Kopijuoti
        </a>
        <DeleteButton
          url={`/map/${id}`}
          question={`Ištrinti žemėlapį „${plainText(name)}“?`}
          onDeleted={() => window.location.assign('/map/list')}
        />
      </div>
    </Popup>
  )
}

export function MapFacts({
  tags,
  details,
}: {
  tags: string[]
  details?: MapPageRecord['details']
}) {
  if (!details && !tags.length) return null

  const facts = details
    ? [
        ['Autorius', details.author || '—'],
        ['Redaguota', new Date(details.editedAt).toLocaleDateString('lt-LT')],
        ...(details.canEdit
          ? [['Paskelbtas', details.isPublished ? 'Taip' : 'Ne']]
          : []),
      ]
    : []

  return (
    <section className="map-viewer__panel">
      <h2 className="subheading">Informacija</h2>
      {facts.length ? (
        <dl className="map-viewer__facts">
          {facts.map(([term, value]) => (
            <div className="map-viewer__row" key={term}>
              <dt className="map-viewer__term">{term}:</dt>
              <dd className="map-viewer__fact">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {tags.length ? (
        <p className="map-viewer__tags">{tags.join(' · ')}</p>
      ) : null}
    </section>
  )
}
