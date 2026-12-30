import {DeleteButton} from 'src/routes/common/DeleteButton.tsx'
import type {MapPageRecord} from './getMapViewParams.ts'
import {plainText} from './markup.tsx'

export function MapActions({id, name}: {id: string; name: string}) {
  return (
    <div className="map-viewer__actions">
      <a className="button" href="/map/list">
        Grįžti į sąrašą
      </a>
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
  )
}

export function MapFacts({
  author,
  editedAt,
  isPublished,
  canEdit,
}: MapPageRecord['details']) {
  const facts = [
    ['Autorius', author || '—'],
    ['Redaguota', new Date(editedAt).toLocaleDateString('lt-LT')],
    ...(canEdit ? [['Paskelbtas', isPublished ? 'Taip' : 'Ne']] : []),
  ]

  return (
    <dl className="map-viewer__facts">
      {facts.map(([term, value]) => (
        <div className="map-viewer__row" key={term}>
          <dt className="map-viewer__term">{term}:</dt>
          <dd className="map-viewer__fact">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
