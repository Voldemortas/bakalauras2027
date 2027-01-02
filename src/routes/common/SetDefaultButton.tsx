import {useState} from 'react'

type SetDefaultButtonProps = {
  url: string
  onSet: () => void
}

export function SetDefaultButton({url, onSet}: SetDefaultButtonProps) {
  const [isSaving, setSaving] = useState(false)
  const [hasFailed, setFailed] = useState(false)

  const save = async () => {
    setSaving(true)
    setFailed(false)
    const response = await fetch(url, {method: 'PUT'}).catch(() => null)
    setSaving(false)
    if (response?.ok) onSet()
    else setFailed(true)
  }

  return (
    <div className="default-button">
      <button
        className="button"
        type="button"
        onClick={() => void save()}
        disabled={isSaving}
      >
        Nustatyti numatytuoju
      </button>
      {hasFailed ? (
        <p className="error-message" role="alert">
          Nepavyko nustatyti.
        </p>
      ) : null}
    </div>
  )
}
