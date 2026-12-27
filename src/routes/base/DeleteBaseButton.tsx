import {useState} from 'react'

type DeleteBaseButtonProps = {
  id: string
  name: string
  userMapCount: number
  onDeleted: () => void
}

export function DeleteBaseButton({
  id,
  name,
  userMapCount,
  onDeleted,
}: DeleteBaseButtonProps) {
  const [isDeleting, setDeleting] = useState(false)
  const [hasFailed, setFailed] = useState(false)

  const remove = async () => {
    const question = `Ištrinti pagrindą „${name}“? Kartu bus ištrinta naudotojų žemėlapių: ${userMapCount}.`
    if (!window.confirm(question)) return
    setDeleting(true)
    setFailed(false)
    const response = await fetch(`/base/${id}`, {method: 'DELETE'}).catch(
      () => null
    )
    if (response?.ok) {
      onDeleted()
      return
    }
    setFailed(true)
    setDeleting(false)
  }

  return (
    <div className="base-delete">
      <button
        className="button button--danger"
        type="button"
        onClick={() => void remove()}
        disabled={isDeleting}
      >
        {isDeleting ? 'Trinama…' : 'Ištrinti'}
      </button>
      {hasFailed ? (
        <p className="base-delete__error" role="alert">
          Nepavyko ištrinti.
        </p>
      ) : null}
    </div>
  )
}
