import type { PromptLibraryGroup } from './PromptLibraryPanel'
import { appendDetailedDescription } from './detailedDescriptionPrompt'

export function appendNegativePrompt(draft: string, preset: string): string {
  const visualText = draft.replace(/<d>[\s\S]*?<\/d>/gi, '')
  const existingTerms = new Set(
    [...visualText.matchAll(/\bAvoid ([^.\r\n]+)\./g)]
      .flatMap(match => match[1].split(',').map(term => term.trim().toLowerCase())),
  )
  const additions = preset.split(/[,\r\n]+/).map(term => term.trim().replace(/\.$/, '')).filter(term => {
    const key = term.toLowerCase()
    if (!key || existingTerms.has(key)) return false
    existingTerms.add(key)
    return true
  })
  if (!additions.length) return draft

  const instruction = `Avoid ${additions.join(', ')}.`
  if (/\b(?:subject_definitions|detailed_description|overall_soundscape|non_diegetic_music)[ \t]*:/i.test(visualText)) {
    return appendDetailedDescription(draft, instruction)
  }

  // Keep the instruction on the existing line so manual window counts stay intact.
  const body = draft.trimEnd()
  const separator = !body ? '' : /[.!?]$/.test(body) ? ' ' : '. '
  return `${body}${separator}${instruction}${draft.slice(body.length)}`
}

export const negativePromptGroups: readonly PromptLibraryGroup[] = [
  {
    title: 'Image Quality & Artifacts',
    entries: [
      ['Soft detail', 'low resolution, pixelation, out of focus, smeared fine detail'],
      ['Compression damage', 'JPEG artifacts, compression blocks, ringing, mosquito noise'],
      ['Noise and banding', 'color noise, luminance noise, color banding, posterization'],
      ['Overprocessed textures', 'oversharpening, sharpening halos, waxy textures, excessive noise reduction'],
    ],
  },
  {
    title: 'Anatomy, Hands & Faces',
    entries: [
      ['Hands and fingers', 'extra fingers, missing fingers, fused fingers, twisted wrists'],
      ['Limbs and joints', 'extra limbs, missing limbs, dislocated joints, distorted body proportions'],
      ['Facial features', 'warped face, misaligned eyes, distorted mouth, malformed ears'],
      ['Teeth and lips', 'extra teeth, fused teeth, warped lips, flickering teeth'],
    ],
  },
  {
    title: 'Identity & Continuity',
    entries: [
      ['Face consistency', 'identity drift, face swapping, changing facial features, shifting eye color'],
      ['Hair and wardrobe', 'changing hairstyle, changing hair color, changing outfit, disappearing accessories'],
      ['Duplicate subjects', 'duplicate people, extra people, cloned faces, merged bodies'],
      ['Scene continuity', 'disappearing props, changing object shape, changing background layout, scale drift'],
    ],
  },
  {
    title: 'Video Motion & Timing',
    entries: [
      ['Frame stability', 'temporal flicker, frame jitter, frame tearing, sudden exposure shifts'],
      ['Natural movement', 'foot sliding, floating feet, rubbery limbs, stiff motion'],
      ['Smooth playback', 'stuttering motion, frozen frames, duplicated frames, abrupt speed changes'],
      ['Motion artifacts', 'ghost trails, motion smearing, frame blending artifacts, warped moving objects'],
    ],
  },
  {
    title: 'Camera & Framing',
    entries: [
      ['Steady camera', 'camera shake, horizon wobble, sudden zoom, unintended camera drift'],
      ['Subject framing', 'cropped head, cut-off limbs, subject leaving frame, unwanted reframing'],
      ['Lens and focus', 'focus hunting, focus breathing, fisheye distortion, edge stretching'],
      ['Unwanted cuts', 'abrupt cuts, jump cuts, accidental transitions, unintended angle change'],
    ],
  },
  {
    title: 'Lighting & Color',
    entries: [
      ['Exposure clipping', 'blown highlights, clipped whites, crushed blacks, lost shadow detail'],
      ['Color shifts', 'color cast, shifting white balance, oversaturation, clipped color channels'],
      ['Lighting consistency', 'lighting flicker, shifting shadows, mismatched light direction, inconsistent reflections'],
      ['Glare and flare', 'unwanted lens flare, distracting glare, excessive bloom, blown specular highlights'],
    ],
  },
  {
    title: 'Background & Compositing',
    entries: [
      ['Clean edges', 'cutout halos, jagged edges, green spill, visible matte seams'],
      ['Background stability', 'warping background, crawling textures, bending walls, shifting perspective'],
      ['Believable contact', 'floating objects, missing contact shadows, mismatched reflections, incorrect occlusion'],
      ['Clear background', 'unexpected background objects, clutter, distracting foreground objects, stray people'],
    ],
  },
  {
    title: 'Text, Logos & Overlays',
    entries: [
      ['Watermarks and branding', 'watermarks, signatures, unwanted logos, stock footage stamps'],
      ['Captions and overlays', 'unwanted subtitles, captions, lower thirds, timecode overlays'],
      ['Text legibility', 'garbled lettering, scrambled characters, misspelled text, duplicated text'],
      ['Borders and interface', 'unwanted borders, black bars, split screen, interface elements'],
    ],
  },
]
