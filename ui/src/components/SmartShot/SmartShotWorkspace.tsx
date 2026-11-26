import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Clapperboard, Download, Film, ImagePlus, Settings, Sparkles, X } from 'lucide-react'
import { cancelJob, characterImageFile, fetchModelOptions, getFileUrl, unloadLlm, uploadImage, type ApiOutput } from '../../api/client'
import { fetchOllamaModels, type OllamaModel } from '../../api/ollama'
import { characterDisplayName } from '../../lib/characters'
import { useStore } from '../../stores/useStore'
import type { ModelDef, ModelOptions } from '../../types'
import { AppModeToggle, SENTINELBrand } from '../AppModeNavigation'
import { CharacterImagePickerButton } from '../Characters/CharacterImagePicker'
import { GlobalQueuePopover } from '../GlobalQueuePopover'
import { ApiKeyField } from '../shared/ApiKeyField'
import { SidebarDialog } from '../Sidebar/SidebarPanels'
import { SavedImagePicker } from './SavedImagePicker'
import { SmartShotProductionPreview } from './SmartShotProductionPreview'
import { SmartShotHistory } from './SmartShotHistory'
import { newSmartShotId, readSmartShotLibrary, storeSmartShotEntry, type SmartShotEntry, type SmartShotSetup } from './smartShotLibrary'
import { composeReferenceSheet, maxReferencesPerRole, referenceRoles as roles, type NamedReference, type ReferenceRole } from './referenceSheets'
import {
  defaultResolution, environmentPrompt, exportEdit, generateImage, generateVideo, OPENAI_IMAGE_MODEL, planSheet, prepareEdit, prepareStoryboardReferences,
  resolutionChoices, storyboardPrompt, storyboardResolution, transitionLabels,
  usesOpeningReference,
  type Aspect, type ProductionSheet, type Shot, type SmartShotResolution,
  type Transition, type WatchJob,
} from './smartShot'

const field = 'w-full rounded-lg border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary focus:border-accent-blue focus:outline-none'
const button = 'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45'
const primary = `${button} bg-toggle-active text-white hover:brightness-110`
const secondary = `${button} border border-border bg-bg-secondary text-text-primary hover:bg-bg-hover`
const maxDuration = 60
const storyboardFields = new Set(['framing', 'angle', 'subjects', 'environment', 'lens', 'blocking'])
const shotFields = [
  ['title', 'Shot title'], ['framing', 'Framing'], ['angle', 'Camera angle'], ['movement', 'Camera movement'],
  ['subjects', 'Subjects'], ['environment', 'Environment'], ['action', 'Action'], ['end_frame', 'Ending beat'],
  ['lens', 'Lens'], ['blocking', 'Blocking'],
] as const

function Field({label, children}: {label: string; children: ReactNode}) {
  return <label className="block min-w-0 text-xs font-medium text-text-secondary"><span className="mb-1.5 block">{label}</span>{children}</label>
}

function downloadSheet(sheet: ProductionSheet) {
  let start = 0
  const shots = sheet.shots.map(shot => {
    const inPoint = start
    start += shot.duration
    return {...shot, start_seconds: inPoint, end_seconds: start}
  })
  const openingFrame = usesOpeningReference(sheet) ? sheet.shots[0].frame : undefined
  const file = new Blob([JSON.stringify({
    ...sheet, shots, duration_seconds: start, opening_frame_reference: openingFrame,
  }, null, 2)], {type: 'application/json'})
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = 'smart-shot-production-sheet.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function SmartShotWorkspace({active}: {active: boolean}) {
  const workspace = useStore(state => state.activeWorkspace)
  const models = useStore(state => state.models)
  const modelsLoaded = useStore(state => state.modelsLoaded)
  const selected = useStore(state => state.selectedModelPerMode)
  const matureMode = useStore(state => state.servicesConfig?.nsfw_mode)
  const plannerProvider = useStore(state => state.servicesConfig?.llm_provider)
  const maskedOpenaiKey = useStore(state => state.servicesConfig?.openai_api_key || '')
  const openaiKeySet = useStore(state => state.servicesConfig?.openai_api_key_set === true)
  const updateServicesConfig = useStore(state => state.updateServicesConfig)
  const toggleSettings = useStore(state => state.toggleSettings)
  const loadOutputs = useStore(state => state.loadOutputs)
  const [story, setStory] = useState('')
  const [aspect, setAspect] = useState<Aspect>('16:9')
  const [count, setCount] = useState(4)
  const [total, setTotal] = useState(16)
  const [imageModelId, setImageModelId] = useState('')
  const [videoModelId, setVideoModelId] = useState('')
  const [plannerId, setPlannerId] = useState('')
  const [ollamaModels, setOllamaModels] = useState<OllamaModel[]>([])
  const [references, setReferences] = useState<ProductionSheet['references']>({subject: [], environment: []})
  const [referencePrompts, setReferencePrompts] = useState<Partial<Record<ReferenceRole, string>>>({})
  const [sheet, setSheet] = useState<ProductionSheet>()
  const [operation, setOperation] = useState('')
  const [job, setJob] = useState<{id: string; message?: string} | null>(null)
  const [error, setError] = useState('')
  const [preferredResolution, setPreferredResolution] = useState<SmartShotResolution>(defaultResolution)
  const [videoSettings, setVideoSettings] = useState<{modelId: string; options?: ModelOptions}>()
  const [highDetail, setHighDetail] = useState(true)
  const [savedImages, setSavedImages] = useState<ReferenceRole>()
  const [openaiImages, setOpenaiImages] = useState(false)
  const [renderModelId, setRenderModelId] = useState('')
  const [historyId, setHistoryId] = useState(newSmartShotId)
  const [library, setLibrary] = useState<SmartShotEntry[]>()
  const [recipeName, setRecipeName] = useState<string>()
  const [notice, setNotice] = useState('')
  const previewVideo = useRef<HTMLVideoElement>(null)
  const setup = useMemo<SmartShotSetup>(() => ({story, aspect, count, total, imageModelId, videoModelId, plannerId,
    references, referencePrompts, preferredResolution, highDetail, openaiImages}),
  [story, aspect, count, total, imageModelId, videoModelId, plannerId, references, referencePrompts, preferredResolution, highDetail, openaiImages])
  const hasDraft = Boolean(story.trim() || sheet || roles.some(role => references[role].length))
  const draftName = sheet?.title || story.trim().replace(/\s+/g, ' ').slice(0, 80) || 'Reference study'

  useEffect(() => {
    if (!hasDraft) return
    try {storeSmartShotEntry({id: historyId, kind: 'history', name: draftName, updated: Date.now(), setup, sheet})}
    catch { /* Explicit save or switching drafts reports storage failures. */ }
  }, [hasDraft, historyId, draftName, setup, sheet])

  useEffect(() => {
    if (!active) return
    let current = true
    void fetchOllamaModels().then(models => { if (current) setOllamaModels(models) }).catch(() => {
      if (current) setOllamaModels([])
    })
    return () => { current = false }
  }, [active])

  const eligible = models.filter(model => matureMode || !model.nsfw_only)
  const imageModels = eligible.filter(model => model.director?.image.compatible && model.director.image_reference_mode && !model.requires_image_reference)
  const videoModels = eligible.filter(model => model.director?.video.short_film_story.compatible
    && (model.director.reference_mode === 'start_frame' || model.director.reference_mode === 'start_end'))
  const localImageModel = imageModels.find(model => model.model_type === imageModelId)
    || imageModels.find(model => model.model_type === 'qwen_image_21_7B')
    || imageModels.find(model => model.is_downloaded && model.model_type === selected.image)
    || imageModels.find(model => model.is_downloaded) || imageModels[0]
  const imageModel = openaiImages ? OPENAI_IMAGE_MODEL : localImageModel
  const imageProviderReady = Boolean(imageModel && (!openaiImages || openaiKeySet))
  const videoModel = videoModels.find(model => model.model_type === videoModelId)
    || videoModels.find(model => model.is_downloaded && model.model_type === selected.video)
    || videoModels.find(model => model.is_downloaded) || videoModels[0]
  const modelId = videoModel?.model_type
  useEffect(() => {
    if (!active || !modelId) return
    let current = true
    void fetchModelOptions(modelId).then(options => {
      if (current) setVideoSettings({modelId, options})
    }).catch(() => {
      if (current) setVideoSettings({modelId})
    })
    return () => {current = false}
  }, [active, modelId])
  const modelOptions = videoSettings?.modelId === modelId ? videoSettings?.options : undefined
  const loadingResolutions = Boolean(modelId && videoSettings?.modelId !== modelId)
  const resolutions = resolutionChoices(modelOptions, aspect)
  const resolution = resolutions.includes(preferredResolution) ? preferredResolution : resolutions[0]
  const imageResolution = storyboardResolution(resolution, highDetail)
  const planner = plannerId === 'maestro' || ollamaModels.some(model => model.name === plannerId)
    ? plannerId : ollamaModels[0]?.name || 'maestro'
  const busy = Boolean(operation)
  const shotTotal = sheet?.shots.reduce((sum, shot) => sum + shot.duration, 0) ?? 0
  const openingReference = sheet && usesOpeningReference(sheet) ? sheet.shots[0].frame : undefined
  const validDuration = shotTotal >= 10 && shotTotal <= maxDuration
  const frameCount = sheet?.shots.filter(shot => shot.frame).length ?? 0
  const readyToRender = sheet && frameCount === sheet.shots.length && validDuration
    && sheet.shots.every(shot => shot.title.trim() && shot.video_prompt.trim() && shot.duration >= 2 && shot.duration <= 10)
  const renderModel = videoModels.find(model => model.model_type === renderModelId) || sheet?.videoModel
  const watch: WatchJob = (id, message) => setJob(id ? {id, message} : null)

  function changeDraft(entry?: SmartShotEntry) {
    if (entry?.id === historyId) {setLibrary(undefined); return}
    try {
      if (hasDraft) storeSmartShotEntry({id: historyId, kind: 'history', name: draftName, updated: Date.now(), setup, sheet})
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save the current draft')
      return
    }
    const source = entry?.setup
    setHistoryId(entry?.kind === 'history' ? entry.id : newSmartShotId())
    setStory(source?.story || ''); setAspect(source?.aspect || '16:9')
    setCount(source?.count ?? 4); setTotal(source?.total ?? 16)
    setImageModelId(source?.imageModelId || ''); setVideoModelId(source?.videoModelId || ''); setPlannerId(source?.plannerId || '')
    setReferences(source?.references || {subject: [], environment: []}); setReferencePrompts(source?.referencePrompts || {})
    setPreferredResolution(source?.preferredResolution || defaultResolution); setHighDetail(source?.highDetail ?? true)
    setOpenaiImages(source?.openaiImages ?? false); setSheet(entry?.sheet)
    setRenderModelId('')
    setSavedImages(undefined); setLibrary(undefined); setRecipeName(undefined); setError(''); setNotice('')
  }

  function showHistory() {
    try {setLibrary(readSmartShotLibrary())}
    catch (failure) {setError(failure instanceof Error ? failure.message : 'Could not open history')}
  }

  function saveRecipe() {
    if (!recipeName?.trim()) return
    try {
      storeSmartShotEntry({id: newSmartShotId(), kind: 'recipe', name: recipeName.trim(), updated: Date.now(), setup: {
        ...setup, imageModelId: localImageModel?.model_type || '', videoModelId: videoModel?.model_type || '',
        plannerId: planner, preferredResolution: resolution,
      }})
      setRecipeName(undefined); setNotice('Recipe saved'); setError('')
    } catch (failure) {setError(failure instanceof Error ? failure.message : 'Could not save recipe')}
  }

  async function continueFromVideo(useFrame: boolean) {
    if (!sheet?.output) return
    const output = sheet.output
    const url = getFileUrl(output, sheet.workspace)
    await run(useFrame ? 'Preparing the selected frame' : 'Preparing video continuation', async () => {
      if (useFrame) {
        const video = previewVideo.current
        if (!video || video.readyState < 2 || video.seeking) throw new Error('Pause on a frame and wait for the video to finish seeking')
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth; canvas.height = video.videoHeight
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Could not read the video frame')
        context.drawImage(video, 0, 0)
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error('Could not save the frame')), 'image/png'))
        const state = useStore.getState()
        state.setGenerationMode('video'); state.setStudioVideoWorkflow('frames'); state.selectModel(sheet.videoModel.model_type)
        state.setStartImage(new File([blob], 'smart-shot-selected-frame.png', {type: 'image/png'}))
        state.setParam('prompt', ''); state.setSidebarMode('studio'); state.setSidebarOpen(true)
        return
      }
      const options = await fetchModelOptions(sheet.videoModel.model_type)
      if (!options.video_continuation) throw new Error('This model cannot extend video in Studio. Use the current frame to start a new clip.')
      const response = await fetch(url)
      if (!response.ok) throw new Error('Could not open the rendered video')
      const file = new File([await response.blob()], output.split(/[/\\]/).at(-1) || 'smart-shot.mp4', {type: 'video/mp4'})
      const uploaded = await uploadImage(file, {reuseIdentical: true})
      const state = useStore.getState()
      state.setGenerationMode('video'); state.setStudioVideoWorkflow('extend'); state.selectModel(sheet.videoModel.model_type)
      state.setContinueVideo(file, uploaded.path, uploaded.url, uploaded.duration_seconds || previewVideo.current?.duration || 0)
      state.setParam('prompt', ''); state.setSidebarMode('studio'); state.setSidebarOpen(true)
    })
  }

  async function run(label: string, work: () => Promise<void>) {
    setOperation(label)
    setError('')
    try {
      await work()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Smart Shot could not finish this step')
    } finally {
      setOperation('')
      setJob(null)
    }
  }

  function addReference(role: ReferenceRole, image: NamedReference) {
    setReferences(current => {
      const list = current[role]
      if (list.length >= maxReferencesPerRole || list.some(item => item.path === image.path)) return current
      const next = image.generated ? [...list, image] : [...list.filter(item => !item.generated), image, ...list.filter(item => item.generated)]
      return {...current, [role]: next}
    })
  }

  async function addFiles(role: ReferenceRole, files: File[], label?: string) {
    if (files.length + references[role].length > maxReferencesPerRole) {
      throw new Error(`Choose up to ${maxReferencesPerRole - references[role].length} more ${role} images`)
    }
    if (files.some(file => !/\.(png|jpe?g|webp)$/i.test(file.name))) throw new Error('Choose PNG, JPEG or WebP images')
    for (const file of files) {
      const image = await uploadImage(file, {reuseIdentical: true})
      addReference(role, {...image, name: file.name, label})
    }
  }

  async function addSavedImages(role: ReferenceRole, images: ApiOutput[]) {
    const files = await Promise.all(images.map(async image => {
      const response = await fetch(image.url)
      if (!response.ok) throw new Error(`Could not read ${image.name}`)
      const file = await response.blob()
      const extension = {'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp'}[file.type]
      if (!extension) throw new Error(`${image.name} must be PNG, JPEG or WebP`)
      return new File([file], `${image.name.replace(/\.[^.]+$/, '')}.${extension}`, {type: file.type})
    }))
    await addFiles(role, files)
  }

  function updateReference(role: ReferenceRole, path: string, label?: string) {
    setReferences(current => {
      const images = current[role]
      return {...current, [role]: label === undefined ? images.filter(image => image.path !== path)
        : images.map(image => image.path === path ? {...image, label} : image)}
    })
  }

  async function generateReference(role: ReferenceRole) {
    if (!imageModel || !imageProviderReady) return
    const sources = references[role]
    const prompt = referencePrompts[role]?.trim()
    const direction = role === 'environment' ? environmentPrompt(story.trim(), undefined, prompt, sources.length > 0) : [
      'Create a clean cinematic reference of the subject. Keep the face, silhouette and wardrobe clearly visible.',
      sources.length > 0 && 'Preserve the likeness and distinguishing features of the reference subject. Use the supplied images or sheet as views of the same subject when they match. Keep facial structure and proportions unchanged.',
      prompt,
    ].filter(Boolean).join(' ')
    await run(`Generating ${role} reference`, async () => {
      const limit = openaiImages ? 16 : imageModel.director?.max_image_refs || Infinity
      const inputs = sources.length > limit ? [await composeReferenceSheet([{role, images: sources}])] : sources
      const image = await generateImage(imageModel, aspect, imageResolution, workspace, direction, inputs, watch, openaiImages)
      addReference(role, {...image, name: `Generated ${role} reference`, generated: true, label: role === 'subject' ? sources[0]?.label : undefined})
    })
  }

  async function createFrames(draft: ProductionSheet, indexes: number[]) {
    let current = draft
    const cast = new Map<string, NamedReference[]>()
    for (const reference of draft.references.subject) {
      const name = reference.label?.trim() || 'Primary subject'
      cast.set(name, [...(cast.get(name) || []), reference])
    }
    for (const [name, views] of cast) {
      if (current.characterSheets?.some(image => image.label === name)) continue
      setOperation(`Generating character sheet for ${name}`)
      const limit = draft.openaiImages ? 16 : draft.imageModel.director?.max_image_refs || Infinity
      const inputs = views.length > limit ? [await composeReferenceSheet([{role: 'subject', images: views}])] : views
      const image = await generateImage(draft.imageModel, '16:9', '1080p', draft.workspace,
        `Professional multi-angle reference sheet for ${name}. Consistent original identity, proportions, hairstyle and costume. Show front, side, rear and three-quarter full-body views, face and profile close-ups, costume, accessories and footwear. Natural posture, hands visible. Neutral backdrop, clear lighting and sharp details. Apply only wardrobe changes requested in this brief: ${draft.story || ''}`,
        inputs, watch, draft.openaiImages)
      current = {...current, characterSheets: [...(current.characterSheets || []), {...image, name, label: name}]}
      setSheet(current)
    }
    if (draft.story && (!draft.references.environment.length || draft.generatedEnvironment)) {
      const locations = new Map(draft.shots.map(shot => [shot.environment, shot])).values()
      for (const shot of locations) {
        if (current.references.environment.some(image => image.label === shot.environment)) continue
        setOperation('Generating the environment from your story')
        const environment = await generateImage(draft.imageModel, draft.aspect, draft.imageResolution, draft.workspace,
          environmentPrompt(draft.story, shot, draft.environmentGuidance, false, draft.set_design), [], watch, draft.openaiImages)
        current = {...current, references: {...current.references, environment: [...current.references.environment, {...environment, name: shot.environment, label: shot.environment}]}, generatedEnvironment: true}
        setSheet(current)
      }
    }
    for (const index of indexes) {
      const shot = current.shots[index]
      setOperation(`Generating storyboard frame ${index + 1} of ${current.shots.length}`)
      const sharedOpening = usesOpeningReference(current)
      const openingAnchor = sharedOpening && index > 0 ? current.shots[0].frame : undefined
      if (sharedOpening && index > 0 && !openingAnchor) throw new Error('Generate shot 1 first so later frames can use its reference')
      const anchors = await prepareStoryboardReferences(current, shot, openingAnchor)
      const frame = await generateImage(current.imageModel, current.aspect, current.imageResolution, current.workspace,
        storyboardPrompt(current.continuity, shot, anchors, current.visual_style), anchors.images, watch, current.openaiImages)
      current = {...current, output: undefined, projectId: undefined, shots: current.shots.map((existing, position) => {
        if (index === position) return {...existing, frame, video: undefined}
        if (index === 0 && sharedOpening) return {...existing, frame: undefined, video: undefined}
        return existing
      })}
      setSheet(current)
    }
  }

  async function createProductionSheet() {
    if (!imageModel || !videoModel || !imageProviderReady) return
    await run('Planning the production sheet', async () => {
      const draft = await planSheet({
        story: story.trim(), count, total, workspace, aspect, resolution, imageResolution,
        references, imageModel, videoModel,
        ollamaModel: planner === 'maestro' ? undefined : planner,
        openaiImages: openaiImages || undefined,
      })
      draft.environmentGuidance = referencePrompts.environment?.trim()
      if (sheet) {
        storeSmartShotEntry({id: historyId, kind: 'history', name: sheet.title, updated: Date.now(), sheet, setup: {
          ...setup, story: sheet.story ?? story, references: sheet.references, aspect: sheet.aspect,
          count: sheet.shots.length, total: shotTotal, preferredResolution: sheet.resolution,
          imageModelId: sheet.openaiImages ? setup.imageModelId : sheet.imageModel.model_type,
          videoModelId: sheet.videoModel.model_type, openaiImages: Boolean(sheet.openaiImages),
        }})
        setHistoryId(newSmartShotId())
      }
      setRenderModelId('')
      setSheet(draft)
      if (planner === 'maestro') await unloadLlm().catch(() => undefined)
      await createFrames(draft, draft.shots.map((_, index) => index))
    })
  }

  function editShot(index: number, patch: Partial<Shot>, refreshFrame = false) {
    setSheet(previous => previous && ({
      ...previous, output: undefined, projectId: undefined,
      shots: previous.shots.map((shot, position) => {
        if (position !== index) {
          return index === 0 && refreshFrame && usesOpeningReference(previous)
            ? {...shot, frame: undefined, video: undefined} : shot
        }
        const changesVideo = Object.keys(patch).some(key => key !== 'title')
        return {...shot, ...patch, frame: refreshFrame ? undefined : shot.frame,
          video: changesVideo ? undefined : shot.video}
      }),
    }))
  }

  async function renderSequence(model?: ModelDef) {
    if (!sheet || !readyToRender) return
    let draft: ProductionSheet = sheet
    await run('Rendering the approved shots', async () => {
      if (model && (sheet.output || sheet.videoModel.model_type !== model.model_type)) {
        const options = await fetchModelOptions(model.model_type)
        if (!resolutionChoices(options, sheet.aspect).includes(sheet.resolution)) {
          throw new Error(`${model.name} does not support this sheet’s ${sheet.resolution} ${sheet.aspect} setting. Choose another video model.`)
        }
        if (sheet.output) {
          storeSmartShotEntry({id: historyId, kind: 'history', name: draftName, updated: Date.now(), setup, sheet})
          setHistoryId(newSmartShotId())
        }
        draft = {...sheet, videoModel: model, output: undefined, projectId: undefined,
          shots: sheet.shots.map(shot => ({...shot, video: undefined}))}
        setSheet(draft)
      }
      for (const [index, shot] of draft.shots.entries()) {
        if (shot.video) continue
        setOperation(`Rendering shot ${index + 1} of ${draft.shots.length}`)
        const video = await generateVideo(draft, shot, watch)
        draft = {...draft, shots: draft.shots.map((entry, position) => position === index ? {...entry, video} : entry)}
        setSheet(draft)
      }
      setOperation('Assembling the MP4')
      const project = await prepareEdit(draft)
      draft = {...draft, projectId: project.id}
      setSheet(draft)
      const output = await exportEdit(project, watch)
      setSheet({...draft, output})
      void loadOutputs()
    })
  }

  if (!active) return null

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-bg-primary text-text-primary">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-secondary px-4 py-2 sm:px-6">
        <SENTINELBrand />
        <AppModeToggle size="sm" />
        <div className="flex items-center gap-2">
          <GlobalQueuePopover iconSize={18} panelAlign="header-edge" />
          <button type="button" onClick={toggleSettings} aria-label="Settings" className="rounded-lg p-2 text-text-secondary hover:bg-bg-hover"><Settings size={18} /></button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-9">
          <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight"><Clapperboard className="text-accent-blue" /> Smart Shot 2.0</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className={secondary} disabled={busy} onClick={() => changeDraft()}>Create new</button>
            <button type="button" className={secondary} disabled={busy || !hasDraft} onClick={() => setRecipeName(draftName)}>Save recipe</button>
            <button type="button" className={secondary} onClick={showHistory}>History and recipes</button>
            {notice && <span role="status" className="text-sm text-text-secondary">{notice}</span>}
          </div>
          <p className="mt-2 text-sm text-text-secondary">Turn a short scene brief into an editable production sheet. Review each shot before rendering.</p>
          {(operation || error) && (
            <div className="sticky top-0 z-10 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-bg-secondary px-4 py-3 text-sm shadow-lg">
              {operation ? <p role="status">{operation}{job?.message && <span className="ml-2 text-text-secondary">{job.message}</span>}</p> : <p role="alert" className="text-text-primary">{error}</p>}
              {job && <button type="button" className={secondary} onClick={() => void cancelJob(job.id).catch(failure => setError(failure.message))}>Cancel job</button>}
              {operation && error && <p role="alert" className="w-full text-text-primary">{error}</p>}
            </div>
          )}
          <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(18rem,23rem)_minmax(0,1fr)]">
            <fieldset disabled={busy} className="grid min-w-0 gap-4 rounded-2xl border border-border bg-bg-secondary p-4 sm:p-5">
              <h2 className="text-lg font-semibold">Scene brief</h2>
              <Field label="Story or action"><textarea className={`${field} min-h-24 resize-y`} value={story} maxLength={6000} onChange={event => setStory(event.target.value)} placeholder="A florist locks up at dusk, then spots a folded note under the door." /></Field>
              {roles.map(role => {
                const images = references[role]
                const remaining = maxReferencesPerRole - images.length
                const title = role === 'subject' ? 'Character or subject' : 'Environment'
                return (
                  <div key={role} className="grid gap-2 rounded-xl border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">{title} references</h3>
                      <span className="text-xs text-text-secondary">{images.length}/{maxReferencesPerRole}</span>
                    </div>
                    {role === 'subject' && <p className="text-xs text-text-secondary">Add individual angles or a multi-angle sheet. Use the same name for views of one subject.</p>}
                    {role === 'environment' && <p className="text-xs text-text-secondary">
                      {images.length ? 'Name each location and use that name in your story to match it to a shot.' : 'Smart Shot generates a location from your story if you leave this empty.'}
                    </p>}
                    <div className="grid grid-cols-2 gap-2">
                      {images.map((image, index) => <div key={image.path} className="min-w-0 rounded-lg border border-border p-1.5">
                        <div className="relative">
                          <a href={image.url} target="_blank" rel="noreferrer" title={image.name}>
                            <img className="aspect-square w-full rounded bg-bg-primary object-contain" src={image.url} alt={`${title} reference ${index + 1}`} />
                          </a>
                          <button type="button" className="absolute right-0.5 top-0.5 rounded bg-bg-primary p-1.5 text-text-primary"
                            aria-label={`Remove ${title.toLowerCase()} reference ${index + 1}`} onClick={() => updateReference(role, image.path)}><X size={14} /></button>
                        </div>
                        <input className={`${field} mt-1.5 text-xs`} aria-label={`${title} reference ${index + 1} name`}
                          placeholder={role === 'subject' ? 'Subject name' : 'Location name'} maxLength={60}
                          value={image.label || ''} onChange={event => updateReference(role, image.path, event.target.value)} />
                      </div>)}
                    </div>
                    <Field label={`Upload ${title.toLowerCase()} ${role === 'subject' ? 'images or sheets' : 'images'}`}>
                      <input className={`${field} text-xs`} type="file" multiple disabled={!remaining} accept="image/png,image/jpeg,image/webp" onChange={event => {
                        const files = Array.from(event.target.files || [])
                        event.target.value = ''
                        if (files.length) void run(`Uploading ${role} references`, () => addFiles(role, files))
                      }} />
                    </Field>
                    <div className="flex flex-wrap items-center gap-2">
                      {role === 'subject' && <CharacterImagePickerButton label="Saved characters" maxImages={remaining}
                        onSelect={async (character, views) => {
                          const files = await Promise.all(views.map(view => characterImageFile(character, view)))
                          await addFiles(role, files, characterDisplayName(character.name))
                        }} />}
                      <button className={secondary} type="button" disabled={!remaining} onClick={() => setSavedImages(role)}>Saved images</button>
                    </div>
                    <Field label={role === 'environment' ? 'Optional environment direction' : 'Reference generation prompt'}>
                      <input className={field} value={referencePrompts[role] || ''}
                        onChange={event => setReferencePrompts(current => ({...current, [role]: event.target.value}))}
                        placeholder={role === 'environment' ? 'Add details about the setting or lighting' : images.length ? 'Optional direction for the new image' : 'Describe the image to generate'} />
                    </Field>
                    <button type="button" className={secondary}
                      disabled={!remaining || !imageProviderReady || (!images.length && !referencePrompts[role]?.trim() && !(role === 'environment' && story.trim()))}
                      onClick={() => void generateReference(role)}>
                      <ImagePlus size={16} />{images.length ? 'Generate another reference' : role === 'environment' && story.trim() ? 'Generate from story' : 'Generate reference'}
                    </button>
                  </div>
                )
              })}
              <div className="grid grid-cols-3 gap-2">
                <Field label="Format"><select className={field} value={aspect} onChange={event => setAspect(event.target.value as Aspect)}><option>16:9</option><option>9:16</option></select></Field>
                <Field label="Shots"><select className={field} value={count} onChange={event => {
                  const next = Number(event.target.value)
                  setCount(next)
                  setTotal(current => Math.max(next * 2, Math.min(current, next * 10)))
                }}>{[3, 4, 5, 6].map(value => <option key={value}>{value}</option>)}</select></Field>
                <Field label="Duration"><select className={field} value={total} onChange={event => {
                  const seconds = Number(event.target.value)
                  setTotal(seconds)
                  setCount(current => Math.max(Math.ceil(seconds / 10), Math.min(current, Math.floor(seconds / 2))))
                }}>{Array.from({length: maxDuration - 9}, (_, i) => <option key={i + 10} value={i + 10}>{i + 10}s</option>)}</select></Field>
              </div>
              <Field label="Planning model"><select className={field} value={planner} onChange={event => setPlannerId(event.target.value)}><option value="maestro">Maestro writer (Settings)</option>{ollamaModels.map(model => <option key={model.name} value={model.name}>Ollama · {model.name}</option>)}</select></Field>
              <div className="grid gap-2 rounded-xl border border-border p-3">
                <label className="flex items-center gap-2 text-sm text-text-primary">
                  <input type="checkbox" checked={openaiImages} onChange={event => setOpenaiImages(event.target.checked)} />
                  Use OpenAI to generate images
                </label>
                {openaiImages && <>
                  <p className="text-xs text-text-secondary">{OPENAI_IMAGE_MODEL.name} receives image prompts and attached references. OpenAI API charges apply. Your video renders locally.</p>
                  <ApiKeyField label="OpenAI API key" maskedValue={maskedOpenaiKey} isSet={openaiKeySet}
                    onSave={value => updateServicesConfig({openai_api_key: value.trim()}, {throwOnError: true})} />
                </>}
              </div>
              {!openaiImages && <Field label="Image model"><select className={field} value={localImageModel?.model_type || ''} onChange={event => setImageModelId(event.target.value)}>{!localImageModel && <option value="">No compatible image model</option>}{imageModels.map(model => <option key={model.model_type} value={model.model_type}>{model.name}</option>)}</select></Field>}
              <Field label="Video model"><select className={field} value={videoModel?.model_type || ''} onChange={event => setVideoModelId(event.target.value)}>{!videoModel && <option value="">No compatible video model</option>}{videoModels.map(model => <option key={model.model_type} value={model.model_type}>{model.name}</option>)}</select></Field>
              <Field label="Resolution">
                <select className={field} value={resolution} disabled={loadingResolutions || !videoModel}
                  onChange={event => setPreferredResolution(event.target.value as SmartShotResolution)}>
                  {resolutions.map(preset => <option key={preset} value={preset}>{modelOptions?.resolution_presets?.[preset]?.label || preset}</option>)}
                </select>
              </Field>
              {modelOptions?.resolution_presets?.[resolution]?.hint && (
                <p className="text-xs text-text-secondary">{modelOptions.resolution_presets[resolution].hint}</p>
              )}
              <label className="flex items-start gap-2 text-sm text-text-primary">
                <input type="checkbox" className="mt-1" checked={highDetail} onChange={event => setHighDetail(event.target.checked)} />
                <span>High-detail storyboards<span className="mt-1 block text-xs text-text-secondary">Generate stills at 720p or higher. Video uses the selected resolution.</span></span>
              </label>
              {!modelsLoaded && <p className="text-xs text-text-secondary">Waiting for Maestro’s model list…</p>}
              {planner === 'maestro' && plannerProvider && plannerProvider !== 'local' && <p className="text-xs text-text-secondary">Planning sends this brief and its references to Maestro’s configured writing service.</p>}
              {sheet && <p className="text-xs text-text-secondary">Create a new sheet to apply changes to the scene setup.</p>}
              <button type="button" className={primary} disabled={!imageProviderReady || !videoModel || loadingResolutions || (!story.trim() && !roles.some(role => references[role].length))} onClick={() => void createProductionSheet()}><Sparkles size={16} /> Preview shot plan</button>
            </fieldset>

            <section className="min-w-0 rounded-2xl border border-border bg-bg-secondary p-4 sm:p-5" aria-label="Production sheet">
              {!sheet ? <div className="grid min-h-72 place-content-center justify-items-center gap-2 p-6 text-center"><Film size={30} className="text-text-muted" /><h2 className="text-lg font-semibold">Production sheet</h2><p className="max-w-sm text-sm text-text-secondary">Your storyboard, shot timings and camera directions appear here for review before video generation.</p></div> : (
                <fieldset disabled={busy} className="grid min-w-0 gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h2 className="text-lg font-semibold">{sheet.title}</h2><p className="mt-1 text-xs text-text-secondary">{sheet.shots.length} shots · {shotTotal}s · {sheet.aspect} · Video {sheet.resolution} · Storyboard {sheet.imageResolution} · {frameCount}/{sheet.shots.length} frames</p></div>
                    <button type="button" className={secondary} onClick={() => downloadSheet(sheet)}><Download size={15} /> Export sheet</button>
                  </div>
                  <SmartShotProductionPreview sheet={sheet} />
                  <Field label="Continuity across shots"><textarea className={`${field} resize-y`} value={sheet.continuity} onChange={event => {
                    const continuity = event.target.value
                    setSheet({...sheet, continuity, output: undefined, projectId: undefined, shots: sheet.shots.map(shot => ({...shot, frame: undefined, video: undefined}))})
                  }} /></Field>
                  <div className="flex flex-wrap gap-3">
                    {roles.flatMap(role => sheet.references[role].map((reference, index) => (
                      <figure key={`${role}:${reference.path}`} className="flex items-center gap-2">
                        <a href={reference.url} target="_blank" rel="noreferrer" aria-label={`Open full-size ${role} reference ${index + 1}`}>
                          <img className="h-10 w-12 rounded object-cover" src={reference.url} alt="" />
                        </a>
                        <figcaption className="text-xs capitalize text-text-secondary">
                          {reference.label || (role === 'environment' && sheet.generatedEnvironment ? 'Environment from story' : `${role} ${index + 1}`)}
                        </figcaption>
                      </figure>
                    )))}
                    {openingReference && <figure className="flex items-center gap-2">
                      <img className="h-10 w-12 rounded object-cover" src={openingReference.url} alt="" />
                      <figcaption className="text-xs text-text-secondary">Opening frame reference</figcaption>
                    </figure>}
                  </div>
                  <ol className="grid min-w-0 gap-3">
                    {sheet.shots.map((shot, index) => {
                      const start = sheet.shots.slice(0, index).reduce((sum, entry) => sum + entry.duration, 0)
                      const needsOpening = index > 0 && usesOpeningReference(sheet) && !openingReference
                      return (
                        <li key={index} className="grid min-w-0 gap-3 rounded-xl border border-border bg-bg-primary p-3 md:grid-cols-[minmax(8rem,12rem)_minmax(0,1fr)]">
                          <div className="grid content-start gap-2">
                            <div className={`relative grid place-content-center overflow-hidden rounded-lg bg-bg-tertiary text-text-muted ${sheet.aspect === '9:16' ? 'aspect-[9/16] max-h-60' : 'aspect-video'}`}>
                              {shot.frame ? <a className="absolute inset-0" href={shot.frame.url} target="_blank" rel="noreferrer" aria-label={`Open full-size storyboard for shot ${index + 1}`}>
                                <img className="h-full w-full object-contain" src={shot.frame.url} alt={`Storyboard for shot ${index + 1}`} />
                              </a> : <ImagePlus size={21} aria-hidden="true" />}
                            </div>
                            <button type="button" className={secondary} disabled={needsOpening || !shot.image_prompt.trim()}
                              onClick={() => void run('Preparing storyboard frame', () => createFrames(sheet, [index]))}>
                              {shot.frame ? 'Regenerate frame' : 'Generate frame'}
                            </button>
                            {shot.video && <a className="px-1 text-center text-xs text-accent-blue underline" href={getFileUrl(shot.video, sheet.workspace)} target="_blank" rel="noreferrer">View rendered clip</a>}
                          </div>
                          <div className="grid min-w-0 content-start gap-3">
                            <div className="flex flex-wrap justify-between gap-2 text-xs font-semibold text-text-secondary"><span>Shot {index + 1}</span><span>{start}s–{start + shot.duration}s</span></div>
                            <div className="grid gap-2 sm:grid-cols-2">
                              {shotFields.map(([key, label]) => <Field key={key} label={label}><input className={field} value={shot[key] || ''} onChange={event => editShot(index, {[key]: event.target.value}, storyboardFields.has(key))} /></Field>)}
                              <Field label="Shot duration"><select className={field} value={shot.duration} onChange={event => editShot(index, {duration: Number(event.target.value)})}>{Array.from({length: 9}, (_, n) => <option key={n + 2} value={n + 2}>{n + 2}s</option>)}</select></Field>
                              <Field label="Incoming transition"><select className={field} disabled={index === 0} value={shot.transition} onChange={event => editShot(index, {transition: event.target.value as Transition})}>{Object.entries(transitionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
                            </div>
                            <details className="rounded-lg border border-border px-3 py-2 text-sm"><summary className="cursor-pointer text-text-secondary">Generation prompts</summary><div className="mt-3 grid gap-2">
                              <Field label="Storyboard prompt"><textarea className={`${field} min-h-20 resize-y`} value={shot.image_prompt} onChange={event => editShot(index, {image_prompt: event.target.value}, true)} /></Field>
                              <Field label="Video prompt"><textarea className={`${field} min-h-20 resize-y`} value={shot.video_prompt} onChange={event => editShot(index, {video_prompt: event.target.value})} /></Field>
                            </div></details>
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    {frameCount !== sheet.shots.length && <button type="button" className={secondary} disabled={sheet.shots.some(shot => !shot.frame && !shot.image_prompt.trim())} onClick={() => void run('Resuming storyboards', () => createFrames(sheet, sheet.shots.flatMap((shot, index) => shot.frame ? [] : [index])))}>Generate missing frames</button>}
                    <Field label="Render with video model">
                      <select className={field} value={renderModel?.model_type || ''} onChange={event => setRenderModelId(event.target.value)}>
                        {!videoModels.some(model => model.model_type === sheet.videoModel.model_type) && <option value={sheet.videoModel.model_type}>{sheet.videoModel.name}</option>}
                        {videoModels.map(model => <option key={model.model_type} value={model.model_type}>{model.name}</option>)}
                      </select>
                    </Field>
                    <button type="button" className={`${primary} self-end`} disabled={!readyToRender}
                      onClick={() => void renderSequence(renderModel)}>
                      <Film size={16} /> {sheet.output ? 'Regenerate video' : 'Approve and render video'}
                    </button>
                    {!validDuration && <p className="text-xs text-text-secondary">Set the total duration to 10–{maxDuration} seconds.</p>}
                  </div>
                  {sheet.output && <div className="grid gap-3 rounded-xl border border-border bg-bg-primary p-3">
                    <h3 className="font-semibold">Final sequence</h3>
                    <video ref={previewVideo} controls playsInline className="max-h-[32rem] w-full rounded-lg bg-black" src={getFileUrl(sheet.output, sheet.workspace)} />
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={secondary} onClick={() => void continueFromVideo(false)}>Extend video in Studio</button>
                      <button type="button" className={secondary} onClick={() => void continueFromVideo(true)}>Use current frame in Studio</button>
                    </div>
                    <a className={`${secondary} justify-self-start`} href={getFileUrl(sheet.output, sheet.workspace)} download={sheet.output}><Download size={16} /> Download MP4</a>
                  </div>}
                </fieldset>
              )}
            </section>
          </div>
        </div>
      </div>
      {library && <SmartShotHistory entries={library} busy={busy} onOpen={changeDraft}
        onClose={() => setLibrary(undefined)} onRefresh={showHistory} />}
      {recipeName !== undefined && <SidebarDialog open title="Save Smart Shot recipe" onClose={() => setRecipeName(undefined)}>
        <form className="grid gap-3" onSubmit={event => {event.preventDefault(); saveRecipe()}}>
          <Field label="Recipe name"><input className={field} value={recipeName} onChange={event => setRecipeName(event.target.value)} maxLength={120} /></Field>
          <p className="text-sm text-text-secondary">Save the prompt, references, and generation settings for reuse.</p>
          <button className={primary} type="submit" disabled={!recipeName.trim()}>Save recipe</button>
          {error && <p role="alert" className="text-sm">{error}</p>}
        </form>
      </SidebarDialog>}
      {savedImages && <SavedImagePicker remaining={maxReferencesPerRole - references[savedImages].length}
        onClose={() => setSavedImages(undefined)} onSelect={images => addSavedImages(savedImages, images)} />}
    </main>
  )
}
