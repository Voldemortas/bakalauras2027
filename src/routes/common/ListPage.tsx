import type {ReactNode} from 'react'

export type ListRow = {
  id: string
  name: string
  values: ReactNode[]
  isDefault: boolean
  defaultButton?: ReactNode
  copyHref?: string
  deleteButton: ReactNode
}

type ListPageProps = {
  title: string
  path: string
  newLabel: string
  emptyText: string
  headings: string[]
  rows: ListRow[]
}

export function ListPage({
  title,
  path,
  newLabel,
  emptyText,
  headings,
  rows,
}: ListPageProps) {
  return (
    <main className="list container">
      <div className="list__header">
        <h1 className="heading">{title}</h1>
        <a className="button button--primary" href={`${path}/new`}>
          {newLabel}
        </a>
      </div>
      {rows.length ? (
        <div className="list__scroll">
          <table className="list__table">
            <thead>
              <tr>
                {['Pavadinimas', ...headings, 'Veiksmai'].map((heading) => (
                  <th className="list__heading" scope="col" key={heading}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const {id, name, values, copyHref} = row
                return (
                  <tr key={id}>
                    <th className="list__name" scope="row">
                      {name}
                      {row.isDefault ? (
                        <span className="list__default default-badge">
                          Numatytasis
                        </span>
                      ) : null}
                    </th>
                    {values.map((value, index) => (
                      <td className="list__cell" key={headings[index]}>
                        {value}
                      </td>
                    ))}
                    <td className="list__cell">
                      <div className="list__actions">
                        <a className="button" href={`${path}/${id}`}>
                          Peržiūrėti
                        </a>
                        <a className="button" href={`${path}/${id}/edit`}>
                          Redaguoti
                        </a>
                        {copyHref ? (
                          <a className="button" href={copyHref}>
                            Kopijuoti
                          </a>
                        ) : null}
                        {row.defaultButton}
                        {row.deleteButton}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="list__empty">{emptyText}</p>
      )}
    </main>
  )
}
