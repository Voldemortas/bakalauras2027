import type {ReactNode} from 'react'
import {useBaseForm} from './useBaseForm.tsx'

export function SaveWindow() {
  const {draft, setName, setPublished, isEditing, isSaving} = useBaseForm()
  const summary: [string, ReactNode][] = [
    [
      'Pavadinimas',
      isEditing ? (
        <input
          className="input"
          type="text"
          aria-label="Pavadinimas"
          value={draft.name}
          disabled={isSaving}
          onChange={(e) => setName(e.target.value)}
        />
      ) : (
        draft.name.trim() || '–'
      ),
    ],
    ['SVG nuoroda', draft.svgUrl],
    ['Regionų', draft.regions.length],
    ['Kalibravimo taškų', draft.points.length],
    ['Legendos sritis', draft.legendArea ? 'Pažymėta' : 'Visas žemėlapis'],
    ['Specialieji rašmenys', draft.specialCharacters.trim() || '–'],
  ]

  return (
    <section className="base-save" aria-label="Išsaugojimas">
      <h2 className="heading">Išsaugojimas</h2>
      <dl className="base-save__summary">
        {summary.map(([term, value]) => (
          <div className="base-save__row" key={term}>
            <dt className="base-save__term">{term}</dt>
            <dd className="base-save__value">{value}</dd>
          </div>
        ))}
      </dl>
      <label className="base-save__publish">
        <input
          type="checkbox"
          checked={draft.isPublished}
          disabled={isSaving}
          onChange={(e) => setPublished(e.target.checked)}
        />
        Paskelbtas
      </label>
    </section>
  )
}
