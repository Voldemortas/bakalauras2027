import {useState} from 'react'
import {ListPage} from 'src/routes/common/ListPage.tsx'
import type {BaseListItem} from './getBaseListParams.ts'
import {DeleteBaseButton} from './DeleteBaseButton.tsx'

export default function BaseList({bases}: {bases: BaseListItem[]}) {
  const [listed, setListed] = useState(bases)

  const removeFromList = (deletedId: string) =>
    setListed((current) => current.filter(({id}) => id !== deletedId))

  return (
    <ListPage
      title="Žemėlapių pagrindai"
      path="/base"
      newLabel="Naujas pagrindas"
      emptyText="Pagrindų dar nėra."
      headings={['Regionų', 'Vartotojų žemėlapių', 'Paskelbtas']}
      rows={listed.map((base) => ({
        id: base.id,
        name: base.name,
        values: [
          base.regionCount,
          base.userMapCount,
          base.isPublished ? 'Taip' : 'Ne',
        ],
        deleteButton: (
          <DeleteBaseButton
            id={base.id}
            name={base.name}
            userMapCount={base.userMapCount}
            onDeleted={() => removeFromList(base.id)}
          />
        ),
      }))}
    />
  )
}
