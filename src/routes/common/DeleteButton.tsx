import {useState} from 'react'

type DeleteButtonProps = {
  url: string
  question: string
  onDeleted: () => void
}

export function DeleteButton({url, question, onDeleted}: DeleteButtonProps) {
  const [isDeleting, setDeleting] = useState(false)
  const [hasFailed, setFailed] = useState(false)

  const remove = async () => {
    if (!window.confirm(question)) return
    setDeleting(true)
    setFailed(false)
    const response = await fetch(url, {method: 'DELETE'}).catch(() => null)
    if (response?.ok) {
      onDeleted()
      return
    }
    setFailed(true)
    setDeleting(false)
  }

  return (
    <div className="delete-button">
      <button
        className="button button--danger"
        type="button"
        onClick={() => void remove()}
        disabled={isDeleting}
      >
        {isDeleting ? 'Trinama…' : 'Ištrinti'}
      </button>
      {hasFailed ? (
        <p className="error-message" role="alert">
          Nepavyko ištrinti.
        </p>
      ) : null}
    </div>
  )
}
