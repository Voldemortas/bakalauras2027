import {useState} from 'react'
import {DeleteButton} from 'src/routes/common/DeleteButton.tsx'
import {ListPage} from 'src/routes/common/ListPage.tsx'
import {SetDefaultButton} from 'src/routes/common/SetDefaultButton.tsx'
import type {MapListItem} from './getMapListParams.ts'
import {plainText} from './markup.tsx'

export default function MapList({
  maps,
  canSetDefault,
}: {
  maps: MapListItem[]
  canSetDefault: boolean
}) {
  const [listed, setListed] = useState(maps)

  const removeFromList = (deletedId: string) =>
    setListed((current) => current.filter(({id}) => id !== deletedId))

  const markDefault = ({id, baseId}: MapListItem) =>
    setListed((current) =>
      current.map((map) =>
        map.baseId === baseId ? {...map, isDefault: map.id === id} : map
      )
    )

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
        isDefault: map.isDefault,
        defaultButton:
          canSetDefault && map.isPublished && !map.isDefault ? (
            <SetDefaultButton
              url={`/map/${map.id}/default`}
              onSet={() => markDefault(map)}
            />
          ) : null,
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
