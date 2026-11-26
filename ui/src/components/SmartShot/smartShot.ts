import * as api from '../../api/client'
import { resolveResolution } from '../../stores/useStore'
import type { EditorAsset, EditorProject, ModelDef, ModelOptions, ResolutionPreset } from '../../types'
import { composeReferenceSheet, referenceCaption, referenceGroups, type ImageReference, type References } from './referenceSheets'

export type Aspect = '16:9' | '9:16'
const resolutionHeights = {'480p': 480, '540p': 540, '720p': 720, '768p': 768, '1080p': 1080} as const
export type SmartShotResolution = keyof typeof resolutionHeights
export const defaultResolution: SmartShotResolution = '480p'
export type Transition = 'cut' | 'dissolve' | 'fade_black'
export const OPENAI_IMAGE_MODEL: ModelDef = {
  model_type: 'gpt-image-2.6-sunburst', name: 'OpenAI GPT Image 2.6 Sunburst', family: 'openai', architecture: 'openai',
  is_i2v: false, is_t2v: false, guidance_max_phases: 0, fps: 0,
}
export interface Shot {
  title: string
  duration: number
  subjects: string
  environment: string
  action: string
  framing: string
  angle: string
  movement: string
  end_frame: string
  image_prompt: string
  video_prompt: string
  transition: Transition
  lens?: string
  blocking?: string
  camera_position?: string
  frame?: ImageReference
  video?: string
}

export interface ProductionSheet {
  title: string
  continuity: string
  visual_style?: string
  set_design?: string
  genre?: string
  lighting?: string
  mood?: string
  cinematography?: string
  characterSheets?: References['subject']
  detailed?: boolean
  shots: Shot[]
  workspace: string
  aspect: Aspect
  resolution: SmartShotResolution
  imageResolution: SmartShotResolution
  story?: string
  environmentGuidance?: string
  references: References
  generatedEnvironment?: boolean
  imageModel: ModelDef
  openaiImages?: boolean
  videoModel: ModelDef
  output?: string
  projectId?: string
}

export const TRANSITION_SECONDS = 0.25
export const transitionLabels: Record<Transition, string> = {
  cut: 'Straight cut', dissolve: 'Dissolve', fade_black: 'Dip to black',
}

export function resolutionChoices(options: ModelOptions | undefined, aspect: Aspect): SmartShotResolution[] {
  if (!options || options.hide_resolution_presets) return [defaultResolution]
  const order: ResolutionPreset[] = options.resolution_preset_order || ['480p', '540p', '720p', '1080p']
  const supported = order.filter((preset): preset is SmartShotResolution => {
    const values = options.resolution_presets?.[preset]?.values
    return Object.hasOwn(resolutionHeights, preset) && (!values || Boolean(values[aspect]))
  })
  return supported.length ? supported : [defaultResolution]
}

export function storyboardResolution(preset: SmartShotResolution, highDetail: boolean): SmartShotResolution {
  return highDetail && resolutionHeights[preset] < 720 ? '720p' : preset
}

export function usesOpeningReference(sheet: ProductionSheet): boolean {
  const limit = sheet.imageModel.director?.max_image_refs || 2
  return !sheet.references.environment.length && sheet.references.subject.length < limit
}

export function shotDurations(count: number, total: number): number[] {
  return Array.from({length: count}, (_, index) => (
    Math.floor((index + 1) * total / count) - Math.floor(index * total / count)
  ))
}

export async function planSheet(params: Pick<ProductionSheet, 'workspace' | 'aspect' | 'resolution' | 'imageResolution' | 'references' | 'imageModel' | 'videoModel' | 'openaiImages'> & {
  story: string; count: number; total: number; ollamaModel?: string
}): Promise<ProductionSheet> {
  const {story, count, total, ollamaModel, ...setup} = params
  const groups = referenceGroups(setup.references)
  const roleImages = Object.fromEntries(await Promise.all(groups.map(async group => [
    group.role, (await composeReferenceSheet([group])).filename,
  ])))
  const names = groups.flatMap(({role, images}) => images.flatMap(image => image.label ? [`${role}: ${image.label}`] : []))
  const referenceNotes = groups.some(group => group.images.length > 1) || names.length
    ? `\nReference labels: ${[...new Set(names)].join(', ') || 'see labelled panels'}. Use matching labels verbatim in the shot subjects and environment fields. A sheet can show several angles of a single subject. Keep named subjects and locations distinct.` : ''
  const brief = story + referenceNotes.slice(0, Math.max(0, 6000 - story.length))
  const response = await fetch('/api/v1/smart-shot/plan', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      story: brief, aspect: setup.aspect, durations: shotDurations(count, total),
      ollama_model: ollamaModel,
      ...roleImages,
    }),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.detail || 'Smart Shot planning failed')
  }
  const result: Pick<ProductionSheet, 'title' | 'continuity' | 'visual_style' | 'set_design' | 'genre' | 'lighting' | 'mood' | 'cinematography' | 'shots'> = await response.json()
  return {...setup, ...result, story, detailed: true}
}

export type WatchJob = (jobId: string | null, message?: string) => void

async function waitForOutput(jobId: string, watch: WatchJob): Promise<string> {
  watch(jobId)
  let readFailures = 0
  try {
    for (;;) {
      let status: api.ApiJobStatus
      try {
        status = await api.fetchJobStatus(jobId)
        readFailures = 0
      } catch (error) {
        if (++readFailures === 10) throw error
        watch(jobId, 'Reconnecting to the generation queue…')
        await new Promise(resolve => setTimeout(resolve, 2000))
        continue
      }
      if (status.status === 'completed') {
        if (status.output_files[0]) return status.output_files[0]
        throw new Error('Maestro finished the job without an output file')
      }
      if (status.status === 'failed' || status.status === 'cancelled') {
        throw new Error(status.error || (status.status === 'cancelled' ? 'Generation cancelled' : 'Generation failed'))
      }
      watch(jobId, status.message || status.status)
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  } finally {
    watch(null)
  }
}

async function generate(params: Record<string, unknown>, watch: WatchJob): Promise<string> {
  const submission = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  let jobId: string
  try {
    const receipt = await api.submitGeneration({...params, _client_submission_id: submission})
    jobId = receipt.job_id
  } catch (error) {
    const recovered = await api.fetchJobBySubmission(submission).catch(() => null)
    if (!recovered) throw error
    jobId = recovered.job_id
  }
  return waitForOutput(jobId, watch)
}

async function modelSettings(model: ModelDef, aspect: Aspect, preset: SmartShotResolution) {
  const [defaults, options] = await Promise.all([
    api.fetchDefaults(model.model_type), api.fetchModelOptions(model.model_type),
  ])
  return {defaults, options, resolution: resolveResolution(options, preset, aspect)}
}

export async function generateImage(model: ModelDef, aspect: Aspect, preset: SmartShotResolution, workspace: string, prompt: string,
  references: ImageReference[], watch: WatchJob, openaiImages = false): Promise<ImageReference> {
  if (openaiImages) {
    const response = await fetch('/api/v1/smart-shot/openai-image', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({prompt, aspect, resolution: preset, references: references.map(image => image.filename)}),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.detail || 'OpenAI image generation failed')
    }
    const blob = await response.blob()
    return api.uploadImage(new File([blob], 'smart-shot-openai.png', {type: 'image/png'}), {reuseIdentical: true})
  }
  const {defaults, resolution} = await modelSettings(model, aspect, preset)
  const limit = model.director?.max_image_refs
  if (limit != null && limit > 0 && references.length > limit) {
    throw new Error(`${model.name} accepts ${limit} image reference${limit === 1 ? '' : 's'} per shot. Choose an image model with more reference inputs.`)
  }
  const filename = await generate({
    ...defaults, model_type: model.model_type, generation_mode: 'image', workspace,
    resolution, prompt, image_mode: 1, image_prompt_type: '',
    image_refs: references.map(reference => reference.path),
    video_prompt_type: references.length ? model.director?.image_reference_mode || 'KI' : '',
    video_length: 1, repeat_generation: 1, seed: -1,
  }, watch)
  const response = await fetch(api.getFileUrl(filename, workspace))
  if (!response.ok) throw new Error('Could not read the generated storyboard image')
  const blob = await response.blob()
  return api.uploadImage(new File([blob], filename, {type: blob.type}), {reuseIdentical: true})
}

export function environmentPrompt(story: string, opening?: Shot, guidance?: string, hasImage = false, setDesign?: string): string {
  return [
    'Create one cinematic location reference for the opening of the story. Use a wide establishing view that shows the location layout, materials, time of day, and lighting.',
    story && `Story or action: ${story}`,
    opening && `Opening location: ${opening.environment}. Establish the setting for this action: ${opening.action}.`,
    setDesign && `Set design: ${setDesign}.`,
    guidance && `Additional environment direction: ${guidance}`,
    hasImage && 'Preserve the recognizable layout and defining details of the supplied location image.',
    'Keep the main character out of the frame. Depict only the opening location as a single image, with no captions or grid.',
  ].filter(Boolean).join('\n')
}

export interface StoryboardReferences {
  images: ImageReference[]
  captions: string[]
  hasSubject: boolean
}

export async function prepareStoryboardReferences(sheet: ProductionSheet, shot: Shot, opening?: ImageReference): Promise<StoryboardReferences> {
  const limit = sheet.openaiImages ? 16 : sheet.imageModel.director?.max_image_refs || Infinity
  const hasSubject = sheet.references.subject.length > 0
  const groups = referenceGroups(limit === 1 && hasSubject && sheet.generatedEnvironment
    ? {...sheet.references, environment: []} : sheet.references, shot.environment)
  const images = groups.flatMap(group => group.images)
  if (images.length > limit) {
    const sheets = groups.length > limit ? [groups] : groups.map(group => [group])
    return {
      images: await Promise.all(sheets.map(composeReferenceSheet)),
      captions: sheets.map(panelGroups => panelGroups.map(group => `${group.role} reference${group.images.length > 1 ? ' sheet' : ''}`).join(' and ')),
      hasSubject,
    }
  }
  const captions = groups.flatMap(({role, images: views}) => views.map((view, index) => referenceCaption(role, view, index)))
  const openingAnchor = images.length < limit ? opening : undefined
  return {
    images: openingAnchor ? [...images, openingAnchor] : images,
    captions: openingAnchor ? [...captions, 'opening storyboard frame for continuity'] : captions,
    hasSubject,
  }
}

export function storyboardPrompt(continuity: string, shot: Shot, references: StoryboardReferences, visualStyle?: string): string {
  const identity = references.hasSubject && [
    'Preserve the identity shown in the matching subject references. Use multi-angle sheets as views of the same subject unless the panels identify different named subjects.',
    'For a person, preserve facial structure, age appearance, complexion, hairline, eyes and distinctive marks. For an object or creature, preserve its silhouette, surface details, colours and distinguishing marks.',
    'Use the first matching subject view for likeness when later views disagree. Use subject references over conflicting written appearance details. Keep each named subject distinct and keep the subject out of shots that specify an empty scene.',
  ].join(' ')
  return [
    identity,
    shot.image_prompt,
    references.captions.map((caption, index) => `Image ${index + 1}: ${caption}.`).join(' '),
    'Use environment images for matching locations only. Do not blend separate locations or reproduce a reference grid in the frame.',
    `Continuity: ${continuity}. Recompose for this shot using ${shot.framing}, ${shot.angle}.`,
    shot.lens && `Lens: ${shot.lens}.`,
    shot.blocking && `Opening composition follows this blocking: ${shot.blocking}.`,
    visualStyle && `Visual direction: ${visualStyle}.`,
    `Subjects on camera: ${shot.subjects}. Environment: ${shot.environment}.`,
    'Create one clean cinematic still. Keep the main subject sharply resolved, with legible facial or surface details, natural proportions and anatomically correct visible hands and limbs. Keep motion blur away from the main subject. No warped features, duplicated body parts, captions or grid.',
  ].filter(Boolean).join('\n')
}

export function videoDirection(sheet: ProductionSheet, shot: Shot): string {
  return [
    `One continuous ${shot.framing} shot, ${shot.angle}. Camera movement: ${shot.movement}.`,
    shot.lens && `Lens: ${shot.lens}.`,
    shot.blocking && `Blocking: ${shot.blocking}.`,
    shot.video_prompt, `Action: ${shot.action}. End frame: ${shot.end_frame}.`,
    `Subjects: ${shot.subjects}. Environment: ${shot.environment}. Continuity: ${sheet.continuity}.`,
    sheet.visual_style && `Visual direction: ${sheet.visual_style}.`,
  ].filter(Boolean).join('\n')
}

function sourceDuration(shot: Shot): number {
  return shot.duration + (shot.transition === 'dissolve' ? TRANSITION_SECONDS : 0)
}

export async function generateVideo(sheet: ProductionSheet, shot: Shot, watch: WatchJob): Promise<string> {
  if (!shot.frame) throw new Error(`Generate the storyboard frame for ${shot.title} first`)
  const model = sheet.videoModel
  const {defaults, options, resolution} = await modelSettings(model, sheet.aspect, sheet.resolution)
  const fps = options.fps || model.fps || 24
  const minimum = model.director?.clip_min_frames || options.frames_minimum || 1
  const step = model.director?.clip_frame_step || options.frames_steps || 1
  const outputFrames = Math.ceil(sourceDuration(shot) * fps) + 1
  const frames = minimum + Math.max(0, Math.ceil((outputFrames - minimum) / step)) * step
  const maximum = model.director?.clip_max_frames || options.frames_maximum
  if (maximum && frames > maximum) throw new Error(`${shot.title} is too long for ${model.name}. Shorten the shot and try again.`)
  return generate({
    ...defaults, model_type: model.model_type, generation_mode: 'video', workspace: sheet.workspace,
    resolution, video_length: frames, image_mode: 0, image_start: shot.frame.path, image_prompt_type: 'S',
    video_prompt_type: '', image_refs: [], repeat_generation: 1, multi_prompts_gen_type: 0,
    minimax_h3_window_storyboard: false, seed: -1,
    prompt: videoDirection(sheet, shot),
  }, watch)
}

async function probeShot(workspace: string, shot: Shot, index: number): Promise<EditorAsset> {
  if (!shot.video) throw new Error(`Shot ${index + 1} is missing its clip`)
  const name = shot.video.split(/[/\\]/).at(-1) || shot.video
  const source = {name, workspace, origin: 'output' as const}
  const probe = await api.probeEditorMedia(source, workspace)
  return {
    ...source, id: `smart-shot-asset-${index + 1}`, type: 'video', path: probe.path,
    url: api.getFileUrl(shot.video, workspace), duration: probe.duration,
    width: probe.width, height: probe.height, fps: probe.fps, has_audio: probe.has_audio, size: probe.size,
  }
}

export async function prepareEdit(sheet: ProductionSheet): Promise<EditorProject> {
  if (sheet.projectId) return api.fetchEditorProject(sheet.projectId, sheet.workspace)
  const assets = await Promise.all(sheet.shots.map((shot, index) => probeShot(sheet.workspace, shot, index)))
  const [first] = assets
  let cursor = 0
  const items = sheet.shots.map((shot, index) => {
    const asset = assets[index]
    const overlap = shot.transition === 'dissolve' ? TRANSITION_SECONDS : 0
    const dipIn = shot.transition === 'fade_black'
    const dipOut = sheet.shots[index + 1]?.transition === 'fade_black'
    const duration = sourceDuration(shot)
    if (asset.duration < duration - 0.25) {
      throw new Error(`Shot ${index + 1} rendered ${asset.duration.toFixed(2)}s but needs ${duration.toFixed(2)}s. Try a shorter shot or another video model.`)
    }
    const item = {
      id: `smart-shot-${index + 1}`, name: shot.title, asset_id: asset.id,
      start: cursor - overlap, duration, source_in: 0, speed: Math.min(1, asset.duration / duration),
      volume: 1, opacity: 1, fit: 'cover' as const, transform: {x: 0, y: 0, scale: 1, rotation: 0},
      fade_in: overlap || (dipIn ? TRANSITION_SECONDS : 0), fade_out: dipOut ? TRANSITION_SECONDS : 0,
      transition_in: dipIn ? 'fade_black' as const : overlap ? 'dissolve' as const : 'none' as const,
      transition_out: dipOut ? 'fade_black' as const : 'none' as const,
      ...(overlap ? {transition_overlap: overlap} : {}),
    }
    cursor += shot.duration
    return item
  })
  const shortEdge = resolutionHeights[sheet.resolution]
  const longEdge = 2 * Math.round(shortEdge * 16 / 18)
  const [width, height] = sheet.aspect === '9:16' ? [shortEdge, longEdge] : [longEdge, shortEdge]
  const project = await api.createEditorProject({
    name: sheet.title, workspace: sheet.workspace,
    canvas: {width, height, fps: first.fps},
  })
  return api.saveEditorProject({
    ...project,
    assets: Object.fromEntries(assets.map(asset => [asset.id, asset])),
    tracks: project.tracks.map(track => track.id === 'video-main' ? {...track, items} : track),
    export: {...project.export, format: 'mp4', resolution: 'canvas', filename: `Smart Shot - ${sheet.title}`, quality: 'balanced'},
  })
}

export async function exportEdit(project: EditorProject, watch: WatchJob): Promise<string> {
  const {job_id} = await api.exportEditorProject(project)
  return waitForOutput(job_id, watch)
}
