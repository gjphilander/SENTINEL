import { PromptLibraryPanel } from './PromptLibraryPanel'
import { cameraPromptGroups } from './cameraPrompts'
import { appendDetailedDescription, detailedDescriptionField } from './detailedDescriptionPrompt'

export function CameraPromptPanel() {
  return (
    <PromptLibraryPanel
      library="camera"
      title="Camera movements"
      categoryLabel="Movement type"
      groups={cameraPromptGroups}
      field={detailedDescriptionField}
      instructions="Insert adds the movement to the detailed_description field in Studio."
      searchPlaceholder="Search camera movements"
      formatPrompt={(name, direction) => `${name}. ${direction}`}
      insertIntoDraft={appendDetailedDescription}
    />
  )
}
