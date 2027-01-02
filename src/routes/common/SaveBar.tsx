import {useId, useState} from 'react'
import {useDismiss} from './useDismiss.ts'

function MissingList({id, problems}: {id: string; problems: string[]}) {
  const [isOpen, setOpen] = useState(false)
  const {rootRef, toggleRef, onBlur} = useDismiss(isOpen, setOpen)

  return (
    <div className="save-bar__missing" ref={rootRef} onBlur={onBlur}>
      <button
        className="save-bar__toggle"
        ref={toggleRef}
        type="button"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
      >
        Trūksta: {problems.length}
      </button>
      <ul className="save-bar__problems" id={id} hidden={!isOpen}>
        {problems.map((problem) => (
          <li className="save-bar__problem" key={problem}>
            {problem}
          </li>
        ))}
      </ul>
    </div>
  )
}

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
    ? {modifier: 'unsaved', text: 'Neišsaugota'}
    : isSaved
      ? {modifier: 'saved', text: 'Išsaugota'}
      : null
  const shown = error ? {modifier: 'failed', text: error} : state

  return (
    <div className="save-bar">
      {shown && !isSaving ? (
        <p
          className={`save-bar__status save-bar__status--${shown.modifier}`}
          role={error ? 'alert' : 'status'}
        >
          {shown.text}
        </p>
      ) : null}
      {problems.length ? (
        <MissingList id={problemsId} problems={problems} />
      ) : null}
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
