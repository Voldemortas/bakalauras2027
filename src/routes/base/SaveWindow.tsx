import {baseProblems} from './baseDraft.ts'
import {useBaseUpload} from './useBaseUpload.tsx'

export function SaveWindow() {
  const {draft, setPublished, save, isSaving, saveError} = useBaseUpload()
  const problems = baseProblems(draft)
  const summary = [
    ['Pavadinimas', draft.name.trim() || '–'],
    ['SVG nuoroda', draft.svgUrl],
    ['Regionų', draft.regions.length],
    ['Kalibravimo taškų', draft.points.length],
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
      {problems.length ? (
        <ul className="base-save__problems">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}
      {saveError ? (
        <p className="base-save__error" role="alert">
          {saveError}
        </p>
      ) : null}
      <button
        className="button button--primary base-save__button"
        type="button"
        onClick={() => void save()}
        disabled={isSaving || problems.length > 0}
      >
        {isSaving ? 'Saugoma…' : 'Išsaugoti'}
      </button>
    </section>
  )
}
