import {useState} from 'react'
import {DeleteButton} from 'src/routes/common/DeleteButton.tsx'
import {ListPage} from 'src/routes/common/ListPage.tsx'
import type {MapListItem} from './getMapListParams.ts'
import {plainText} from './markup.tsx'

export default function MapList({maps}: {maps: MapListItem[]}) {
  const [listed, setListed] = useState(maps)

  const removeFromList = (deletedId: string) =>
    setListed((current) => current.filter(({id}) => id !== deletedId))

  return (
    <ListPage
      title="Žemėlapiai"
      path="/map"
      newLabel="Naujas žemėlapis"
      emptyText="Žemėlapių dar nėra."
      headings={['Pagrindas', 'Autorius', 'Redaguota', 'Paskelbtas']}
      rows={listed.map((map) => ({
        id: map.id,
        name: map.name,
        values: [
          map.baseName,
          map.createdBy ?? '—',
          new Date(map.editedAt).toLocaleDateString('lt-LT'),
          map.isPublished ? 'Taip' : 'Ne',
        ],
        copyHref: `/map/${map.id}/copy`,
        deleteButton: (
          <DeleteButton
            url={`/map/${map.id}`}
            question={`Ištrinti žemėlapį „${plainText(map.name)}“?`}
            onDeleted={() => removeFromList(map.id)}
          />
        ),
      }))}
    />
  )
}
