import { useStore } from '../../stores/useStore'
import { PromptLibraryPanel } from './PromptLibraryPanel'
import { appendNegativePrompt, negativePromptGroups } from './negativePrompts'

export function NegativePromptPanel() {
  const isVisualStudio = useStore(s => s.sidebarMode === 'studio' && (
    s.generationMode === 'image' || s.generationMode === 'avatar'
    || (s.generationMode === 'video' && s.studioVideoWorkflow !== 'titles' && s.studioVideoWorkflow !== 'animate')
  ))
  const isMultiClip = useStore(s => s.generationMode === 'video' && s.params.image_mode === 2)
  const hasClips = useStore(s => s.clips.length > 0)
  const insertUnavailableReason = !isVisualStudio
    ? 'Open a Studio image or video prompt to insert presets.'
    : isMultiClip && !hasClips ? 'Add a clip to insert presets into its prompt.' : undefined

  return (
    <PromptLibraryPanel
      library="negative-prompts"
      title="Negative prompts"
      categoryLabel="Negative prompt category"
      groups={negativePromptGroups}
      instructions="Insert adds an “Avoid …” instruction to your Studio prompt."
      insertIntoClips={isMultiClip}
      insertUnavailableReason={insertUnavailableReason}
      searchPlaceholder="Search negative prompts"
      insertIntoDraft={appendNegativePrompt}
    />
  )
}
