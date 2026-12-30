import {useState, type SubmitEvent} from 'react'
import {DeleteButton} from 'src/routes/common/DeleteButton.tsx'
import type {AdminRecord, AdminUser} from './getAdminParams.ts'

const ROLE_NAMES = {admin: 'Administratorius', editor: 'Redaktorius'}
const HEADINGS = ['Vartotojas', 'Rolė', 'Paskutinė veikla', 'Veiksmai']

type Credentials = {username: string; password: string}

type NewUserFormProps = {
  created: Credentials | null
  onCreated: (credentials: Credentials) => void
}

function NewUserForm({created, onCreated}: NewUserFormProps) {
  const [username, setUsername] = useState('')
  const [isSaving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const create = async (event: SubmitEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    const response = await fetch('/admin/users', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({username}),
    }).catch(() => null)
    const result = (await response?.json().catch(() => null)) as
      (Credentials & {errors?: string[]}) | null
    if (response?.ok && result) {
      setUsername('')
      onCreated(result)
    } else {
      setError(['Nepavyko sukurti.', ...(result?.errors ?? [])].join(' '))
    }
    setSaving(false)
  }

  return (
    <section className="admin-panel__card">
      <h2 className="subheading">Naujas vartotojas</h2>
      <form
        className="admin-panel__form"
        onSubmit={(event) => void create(event)}
      >
        <input
          className="input admin-panel__input"
          type="text"
          aria-label="Vartotojo vardas"
          placeholder="Vartotojo vardas"
          autoComplete="off"
          required
          value={username}
          disabled={isSaving}
          onChange={(e) => setUsername(e.target.value)}
        />
        <button
          className="button button--primary"
          type="submit"
          disabled={isSaving}
        >
          {isSaving ? 'Kuriama…' : 'Sukurti'}
        </button>
      </form>
      {error ? (
        <p className="error-message" role="alert">
          {error}
        </p>
      ) : null}
      {created ? (
        <p className="admin-panel__success" role="status">
          Sukurtas vartotojas{' '}
          <code className="admin-panel__credential">{created.username}</code>.
          Slaptažodis:{' '}
          <code className="admin-panel__credential">{created.password}</code>.
          Nusikopijuokite jį dabar – vėliau jis nebus rodomas.
        </p>
      ) : null}
    </section>
  )
}

export default function AdminPanel({users, currentUsername}: AdminRecord) {
  const [listed, setListed] = useState(users)
  const [created, setCreated] = useState<Credentials | null>(null)

  const addToList = (credentials: Credentials) => {
    const {username} = credentials
    setCreated(credentials)
    const user: AdminUser = {
      username,
      role: 'editor',
      lastSeenAt: null,
    }
    setListed((current) => [...current, user])
  }

  const removeFromList = (deleted: string) => {
    setListed((current) => current.filter(({username}) => username !== deleted))
    setCreated((current) => (current?.username === deleted ? null : current))
  }

  return (
    <main className="list container">
      <h1 className="heading">Administravimas</h1>
      <NewUserForm created={created} onCreated={addToList} />
      <div className="list__scroll">
        <table className="list__table">
          <thead>
            <tr>
              {HEADINGS.map((heading) => (
                <th className="list__heading" scope="col" key={heading}>
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {listed.map(({username, role, lastSeenAt}) => (
              <tr key={username}>
                <th className="list__name" scope="row">
                  {username}
                </th>
                <td className="list__cell">{ROLE_NAMES[role]}</td>
                <td className="list__cell">
                  {lastSeenAt === null
                    ? 'Nėra sesijos'
                    : new Date(lastSeenAt).toLocaleString('lt-LT')}
                </td>
                <td className="list__cell">
                  {username === currentUsername ? null : (
                    <div className="list__actions">
                      <DeleteButton
                        url={`/admin/users/${encodeURIComponent(username)}`}
                        question={`Ištrinti vartotoją „${username}“? Vartotojo žemėlapiai liks be autoriaus.`}
                        onDeleted={() => removeFromList(username)}
                      />
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}
