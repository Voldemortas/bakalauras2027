import {DeleteButton} from 'src/routes/common/DeleteButton.tsx'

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
  return (
    <DeleteButton
      url={`/base/${id}`}
      question={`Ištrinti pagrindą „${name}“? Kartu bus ištrinta vartotojų žemėlapių: ${userMapCount}.`}
      onDeleted={onDeleted}
    />
  )
}
