import {useState} from 'react'
import type {BaseListItem} from './getBaseListParams.ts'
import {DeleteBaseButton} from './DeleteBaseButton.tsx'

const HEADINGS = [
  'Pavadinimas',
  'Regionų',
  'Naudotojų žemėlapių',
  'Paskelbtas',
  'Veiksmai',
]

export default function BaseList({bases}: {bases: BaseListItem[]}) {
  const [listed, setListed] = useState(bases)

  const removeFromList = (deletedId: string) =>
    setListed((current) => current.filter(({id}) => id !== deletedId))

  return (
    <main className="base-list">
      <div className="base-list__header">
        <h1 className="heading">Žemėlapių pagrindai</h1>
        <a className="button button--primary base-list__link" href="/base/new">
          Naujas pagrindas
        </a>
      </div>
      {listed.length ? (
        <div className="base-list__scroll">
          <table className="base-list__table">
            <thead>
              <tr>
                {HEADINGS.map((heading) => (
                  <th className="base-list__heading" scope="col" key={heading}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {listed.map((base) => (
                <tr key={base.id}>
                  <th className="base-list__name" scope="row">
                    {base.name}
                  </th>
                  <td className="base-list__cell">{base.regionCount}</td>
                  <td className="base-list__cell">{base.userMapCount}</td>
                  <td className="base-list__cell">
                    {base.isPublished ? 'Taip' : 'Ne'}
                  </td>
                  <td className="base-list__cell">
                    <div className="base-list__actions">
                      <a
                        className="button base-list__link"
                        href={`/base/${base.id}`}
                      >
                        Peržiūrėti
                      </a>
                      <a
                        className="button base-list__link"
                        href={`/base/${base.id}/edit`}
                      >
                        Redaguoti
                      </a>
                      <DeleteBaseButton
                        id={base.id}
                        name={base.name}
                        userMapCount={base.userMapCount}
                        onDeleted={() => removeFromList(base.id)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="base-list__empty">Pagrindų dar nėra.</p>
      )}
    </main>
  )
}
