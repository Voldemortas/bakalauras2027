import {useId} from 'react'

export function SaveBar({
  problems,
  isSaving,
  isSaved,
  hasUnsavedChanges,
  error,
  onSave,
}: {
  problems: string[]
  isSaving: boolean
  isSaved: boolean
  hasUnsavedChanges: boolean
  error: string
  onSave: () => void
}) {
  const problemsId = useId()
  const state = hasUnsavedChanges
    ? {modifier: 'unsaved', text: 'Neišsaugoti pakeitimai.'}
    : isSaved
      ? {modifier: 'saved', text: 'Išsaugota.'}
      : null
  const shown = error ? {modifier: 'failed', text: error} : state

  return (
    <div className="save-bar">
      <div className="save-bar__messages">
        {shown && !isSaving ? (
          <p
            className={`save-bar__status save-bar__status--${shown.modifier}`}
            role={error ? 'alert' : 'status'}
          >
            {shown.text}
          </p>
        ) : null}
        {problems.length ? (
          <ul className="save-bar__problems" id={problemsId}>
            {problems.map((problem) => (
              <li className="save-bar__problem" key={problem}>
                {problem}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <button
        className="button button--primary save-bar__button"
        type="button"
        aria-describedby={problems.length ? problemsId : undefined}
        onClick={onSave}
        disabled={isSaving || problems.length > 0}
      >
        {isSaving ? 'Saugoma…' : 'Išsaugoti'}
      </button>
    </div>
  )
}
