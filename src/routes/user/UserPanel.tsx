import {useState, type SubmitEvent, type ReactNode} from 'react'
import type {UserRecord} from './getUserParams.ts'
import {MIN_PASSWORD_LENGTH, passwordProblem} from './userChecks.ts'

const FAILED = 'Nepavyko išsaugoti.'

function useSave(url: string) {
  const [isSaving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [isSaved, setSaved] = useState(false)

  const reset = () => {
    setError('')
    setSaved(false)
  }

  const save = async (body: object) => {
    reset()
    setSaving(true)
    const response = await fetch(url, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
    }).catch(() => null)
    if (response?.ok) {
      setSaved(true)
    } else {
      const result = (await response?.json().catch(() => null)) as {
        errors?: string[]
      } | null
      setError([FAILED, ...(result?.errors ?? [])].join(' '))
    }
    setSaving(false)
    return response?.ok === true
  }

  return {isSaving, error, isSaved, setError, reset, save}
}

type CardProps = {
  title: string
  action: string
  success: string
  state: ReturnType<typeof useSave>
  onSubmit: () => void
  children: ReactNode
}

function Card({title, action, success, state, onSubmit, children}: CardProps) {
  const submit = (event: SubmitEvent) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <section className="user-panel__card">
      <h2 className="subheading">{title}</h2>
      <form className="user-panel__form" onSubmit={submit}>
        {children}
        {state.error ? (
          <p className="error-message" role="alert">
            {state.error}
          </p>
        ) : null}
        {state.isSaved ? (
          <p className="user-panel__success" role="status">
            {success}
          </p>
        ) : null}
        <button
          className="button button--primary user-panel__button"
          type="submit"
          disabled={state.isSaving}
        >
          {state.isSaving ? 'Saugoma…' : action}
        </button>
      </form>
    </section>
  )
}

function InfoForm({disclosedInfo}: {disclosedInfo: string}) {
  const [info, setInfo] = useState(disclosedInfo)
  const state = useSave('/user/info')

  return (
    <Card
      title="Vieša informacija"
      action="Išsaugoti"
      success="Išsaugota."
      state={state}
      onSubmit={() => void state.save({disclosedInfo: info})}
    >
      <label className="user-panel__label">
        Vieša informacija
        <input
          className="input"
          type="text"
          value={info}
          disabled={state.isSaving}
          onChange={(e) => {
            setInfo(e.target.value)
            state.reset()
          }}
        />
      </label>
      <p className="user-panel__hint">
        Rodoma visiems kaip jūsų žemėlapių autorius.
      </p>
    </Card>
  )
}

const EMPTY_PASSWORDS = {current: '', next: '', repeated: ''}

const PASSWORD_FIELDS = [
  ['current', 'Dabartinis slaptažodis', 'current-password'],
  ['next', 'Naujas slaptažodis', 'new-password'],
  ['repeated', 'Pakartok naują slaptažodį', 'new-password'],
] as const

function PasswordForm({username}: {username: string}) {
  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS)
  const state = useSave('/user/password')

  const submit = async () => {
    const problem =
      passwordProblem(passwords.next) ??
      (passwords.next === passwords.repeated
        ? null
        : 'Slaptažodžiai nesutampa.')
    if (problem) {
      state.reset()
      state.setError(problem)
      return
    }
    const isSaved = await state.save({
      currentPassword: passwords.current,
      newPassword: passwords.next,
    })
    if (isSaved) setPasswords(EMPTY_PASSWORDS)
  }

  return (
    <Card
      title="Slaptažodžio keitimas"
      action="Keisti slaptažodį"
      success="Slaptažodis pakeistas."
      state={state}
      onSubmit={() => void submit()}
    >
      <input type="hidden" autoComplete="username" value={username} />
      {PASSWORD_FIELDS.map(([name, label, autoComplete]) => (
        <label className="user-panel__label" key={name}>
          {label}
          <input
            className="input"
            type="password"
            autoComplete={autoComplete}
            value={passwords[name]}
            disabled={state.isSaving}
            onChange={(e) => {
              setPasswords({...passwords, [name]: e.target.value})
              state.reset()
            }}
          />
        </label>
      ))}
      <p className="user-panel__hint">
        Bent {MIN_PASSWORD_LENGTH} simboliai. Pakeitus slaptažodį, kituose
        įrenginiuose būsite atjungti.
      </p>
    </Card>
  )
}

export default function UserPanel({username, disclosedInfo}: UserRecord) {
  return (
    <main className="user-panel">
      <h1 className="heading">
        Vartotojas <span className="user-panel__username">{username}</span>
      </h1>
      <InfoForm disclosedInfo={disclosedInfo} />
      <PasswordForm username={username} />
    </main>
  )
}
