import { uploadImage } from '../../api/client'

export type ReferenceRole = 'subject' | 'environment'
export type ImageReference = Pick<Awaited<ReturnType<typeof uploadImage>>, 'filename' | 'path' | 'url'>
export type NamedReference = ImageReference & {name: string; label?: string; generated?: boolean}
export type References = Record<ReferenceRole, NamedReference[]>
export const referenceRoles = ['subject', 'environment'] as const
export const maxReferencesPerRole = 12

export interface ReferenceGroup {
  role: ReferenceRole
  images: NamedReference[]
}

function normalizedWords(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export function referenceGroups(references: References, environment = ''): ReferenceGroup[] {
  const location = ` ${normalizedWords(environment)} `
  // Give an explicitly named location its own image inputs. Unnamed images
  // stay available when the shot does not identify a matching location.
  const matches = references.environment.filter(image => {
    const label = normalizedWords(image.label || '')
    return label && location.includes(` ${label} `)
  })
  return [
    {role: 'subject', images: references.subject},
    {role: 'environment', images: matches.length ? matches : references.environment},
  ].filter((group): group is ReferenceGroup => group.images.length > 0)
}

export function referenceCaption(role: ReferenceRole, image: NamedReference, index: number): string {
  return `${role === 'subject' ? 'Subject' : 'Environment'} ${index + 1}${image.label ? `: ${image.label}` : ''}`
}

async function encodeCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob)
    else reject(new Error('Could not encode the reference sheet'))
  }, 'image/png'))
}

/** Keep labelled views readable when an engine accepts a single image. */
export async function composeReferenceSheet(groups: ReferenceGroup[]): Promise<ImageReference> {
  const panels = groups.flatMap(({role, images}) => images.map((image, index) => ({
    image, caption: referenceCaption(role, image, index),
  })))
  if (panels.length === 1) return panels[0].image
  const columns = Math.min(5, Math.ceil(Math.sqrt(panels.length)))
  const tile = 420
  const footer = 35
  const canvas = document.createElement('canvas')
  canvas.width = columns * tile
  canvas.height = Math.ceil(panels.length / columns) * (tile + footer)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not prepare the reference sheet')
  context.fillStyle = '#171717'
  context.fillRect(0, 0, canvas.width, canvas.height)
  for (const [index, {image, caption}] of panels.entries()) {
    const response = await fetch(image.url)
    if (!response.ok) throw new Error(`Could not read ${image.name}`)
    const bitmap = await createImageBitmap(await response.blob())
    const x = (index % columns) * tile
    const y = Math.floor(index / columns) * (tile + footer)
    const scale = Math.min(tile / bitmap.width, tile / bitmap.height)
    const width = bitmap.width * scale
    const height = bitmap.height * scale
    try {
      context.drawImage(bitmap, x + (tile - width) / 2, y + (tile - height) / 2, width, height)
    } finally {
      bitmap.close()
    }
    context.fillStyle = '#fff'
    context.font = '20px sans-serif'
    context.fillText(caption, x + 8, y + tile + 24, tile - 16)
  }
  const blob = await encodeCanvas(canvas)
  return uploadImage(new File([blob], 'smart-shot-reference-sheet.png', {type: 'image/png'}), {reuseIdentical: true})
}
