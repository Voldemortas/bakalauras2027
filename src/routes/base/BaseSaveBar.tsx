import {SaveBar} from 'src/routes/common/SaveBar.tsx'
import {baseProblems} from './baseDraft.ts'
import {useBaseForm} from './useBaseForm.tsx'

export function BaseSaveBar() {
  const {
    draft,
    save,
    isEditing,
    isPreviewBroken,
    isSaving,
    isSaved,
    hasUnsavedChanges,
    saveError,
  } = useBaseForm()
  const problems = [
    ...baseProblems(draft),
    ...(!isEditing && isPreviewBroken ? ['Nepavyko parodyti SVG.'] : []),
  ]

  return (
    <SaveBar
      problems={problems}
      isSaving={isSaving}
      isSaved={isSaved}
      hasUnsavedChanges={hasUnsavedChanges}
      error={saveError}
      onSave={() => void save()}
    />
  )
}
