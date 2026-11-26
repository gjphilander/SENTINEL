import { transitionLabels, type ProductionSheet } from './smartShot'

export async function renderProductionSheet(sheet: ProductionSheet, width = 3840, height = 2160): Promise<string> {
  const canvas = document.createElement('canvas')
  const subjects = sheet.references.subject
  const castSheets = sheet.characterSheets || []
  const environments = sheet.references.environment
  const locations = [...new Set(sheet.shots.map(shot => shot.environment))]
  const cutColumns = Math.min(7, Math.max(1, sheet.shots.length))
  const cutRows = Math.ceil(sheet.shots.length / cutColumns)
  const locationRows = Math.max(1, Math.ceil(environments.length / 3))
  const castHeight = 325 + Math.max(0, Math.ceil((subjects.length - 1) / 4)) * 124 + Math.max(0, castSheets.length - 1) * 172
  const topHeight = Math.max(castHeight, 198 + locationRows * 123)
  const boardHeight = 149 + topHeight + cutRows * 207 + 230
  const scale = width / 1440
  canvas.width = width
  canvas.height = Math.max(height, Math.ceil(boardHeight * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create the production sheet image')
  ctx.scale(scale, scale)
  ctx.textBaseline = 'top'
  const ink = '#14212b', navy = '#0d1e2b', blue = '#17394e', amber = '#b97420', red = '#ac221d'
  const fill = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h)
  }
  const text = (value: string, x: number, y: number, max: number, options: {
    size?: number; lines?: number; color?: string; bold?: boolean; align?: CanvasTextAlign; serif?: boolean
  } = {}) => {
    const {size = 13, lines = 1, color = ink, bold = false, align = 'left', serif = false} = options
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${serif ? 'Georgia, serif' : 'Arial, sans-serif'}`
    if (lines === 1) {ctx.fillText(value, x, y, max); return}
    const rows: string[] = []
    for (const word of value.trim().split(/\s+/)) {
      const last = rows.at(-1)
      if (last && ctx.measureText(`${last} ${word}`).width <= max) rows[rows.length - 1] = `${last} ${word}`
      else rows.push(word)
    }
    rows.slice(0, lines).forEach((row, index) => ctx.fillText(index === lines - 1 && rows.length > lines ? `${row}…` : row,
      x, y + index * (size + 3), max))
  }
  const band = (label: string, x: number, y: number, w: number) => {
    const gradient = ctx.createLinearGradient(x, y, x + w, y)
    gradient.addColorStop(0, navy); gradient.addColorStop(1, blue)
    ctx.fillStyle = gradient; ctx.fillRect(x, y, w, 25)
    text(label, x + 9, y + 5, w - 18, {size: 15, color: '#fff', bold: true})
  }
  fill(0, 0, 1440, canvas.height / scale, '#f6f7f7')
  const bitmaps = new Map<string, ImageBitmap>()
  const assets = [...subjects, ...castSheets, ...environments, ...sheet.shots.flatMap(shot => shot.frame ? [shot.frame] : [])]
  try {
    for (const url of new Set(assets.map(asset => asset.url))) {
      const response = await fetch(url)
      if (!response.ok) throw new Error('A production-sheet image could not be opened')
      bitmaps.set(url, await createImageBitmap(await response.blob(), {resizeWidth: 1000}))
    }
    const image = (url: string | undefined, x: number, y: number, w: number, h: number, crop = false) => {
      fill(x, y, w, h, '#dee5e8')
      const bitmap = url && bitmaps.get(url)
      if (!bitmap) return
      const ratio = (crop ? Math.max : Math.min)(w / bitmap.width, h / bitmap.height)
      const iw = bitmap.width * ratio, ih = bitmap.height * ratio
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()
      ctx.drawImage(bitmap, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih)
      ctx.restore()
    }
    const card = (url: string, label: string, x: number, y: number, w: number, h: number, crop = false) => {
      image(url, x, y, w, h, crop)
      fill(x, y + h - 18, w, 18, 'rgba(10,22,31,.88)')
      text(label, x + 5, y + h - 15, w - 10, {size: 11, color: '#fff', bold: true})
    }
    const banner = ctx.createLinearGradient(0, 0, 1440, 0)
    banner.addColorStop(0, '#0b1722'); banner.addColorStop(.52, '#20455b'); banner.addColorStop(1, '#0b1722')
    ctx.fillStyle = banner; ctx.fillRect(0, 0, 1440, 61)
    text('Maestro Smart Shot 2.0', 14, 12, 280, {size: 17, bold: true, color: '#fff'})
    text('CINEMATIC PRODUCTION SHEET', 14, 35, 280, {size: 11, color: '#cbdce7'})
    text(sheet.title.toUpperCase(), 720, 10, 770, {size: 37, bold: true, color: '#f3f2e9', align: 'center', serif: true})
    const duration = sheet.shots.reduce((sum, shot) => sum + shot.duration, 0)
    text([`${duration} seconds`, sheet.genre].filter(Boolean).join(' · '), 1425, 11, 280, {size: 16, bold: true, color: '#fff', align: 'right'})
    text(`${sheet.aspect} · ${sheet.resolution} · ${sheet.shots.length} shots`, 1425, 34, 285, {size: 12, color: '#d7e4ec', align: 'right'})

    band('1. CHARACTER REFERENCE', 10, 69, 650)
    band('2. ENVIRONMENT / SET DESIGN', 670, 69, 760)
    const hero = subjects[0]
    const primarySheet = castSheets[0]
    if (hero) card(hero.url, hero.label || hero.name, 10, 100, primarySheet ? 204 : 286, 218)
    if (primarySheet) card(primarySheet.url, `${primarySheet.label || primarySheet.name} · Multi-angle views`, hero ? 220 : 10, 100, hero ? 440 : 650, 218)
    if (!hero && !primarySheet) text('Character direction follows the story and shot plan.', 15, 108, 640, {lines: 2})
    let castY = 324
    text(sheet.continuity, 14, castY, 640, {lines: 3}); castY += 50
    subjects.slice(1).forEach((asset, i) => card(asset.url, asset.label || asset.name,
      10 + i % 4 * 164, castY + Math.floor(i / 4) * 124, 158, 118))
    castY += Math.ceil(Math.max(0, subjects.length - 1) / 4) * 124
    castSheets.slice(1).forEach((asset, i) => card(asset.url, asset.label || asset.name, 10, castY + i * 172, 650, 166))

    environments.forEach((asset, i) => card(asset.url, asset.label || asset.name,
      670 + i % 3 * 255, 100 + Math.floor(i / 3) * 123, 250, 116, true))
    if (!environments.length) text(locations.join(' · ') || 'Environment follows the scene brief.', 677, 110, 738, {lines: 3})
    const mapY = 100 + locationRows * 123
    band('3. CAMERA & ACTION MAP', 670, mapY, 565)
    band('4. COLOUR PALETTE', 1242, mapY, 188)
    const step = 565 / cutColumns
    let start = 0
    sheet.shots.forEach((shot, i) => {
      const x = 670 + (i % cutColumns) * step
      const y = mapY + 31 + Math.floor(i / cutColumns) * 146
      const backdrop = environments.find(asset => asset.label === shot.environment)?.url || shot.frame?.url
      image(backdrop, x, y, step - 3, 74, true)
      fill(x, y + 52, step - 3, 22, 'rgba(14,24,32,.7)')
      fill(x + 4, y + 51, 23, 17, red)
      text(String(i + 1).padStart(2, '0'), x + 7, y + 53, 18, {size: 11, color: '#fff', bold: true})
      if (i % cutColumns < cutColumns - 1 && i < sheet.shots.length - 1) text('→', x + step - 22, y + 53, 18, {color: '#fff', bold: true})
      text(`${start}–${start + shot.duration}s · ${shot.camera_position || shot.angle}`, x + 4, y + 79, step - 9, {size: 10, bold: true})
      text(shot.blocking || shot.action, x + 4, y + 95, step - 9, {size: 10, lines: 3})
      start += shot.duration
    })
    const sample = document.createElement('canvas'); sample.width = sample.height = 24
    const sampleCtx = sample.getContext('2d')
    const colours = new Map<string, number>()
    const paletteAssets = [...environments, ...sheet.shots.flatMap(shot => shot.frame ? [shot.frame] : [])]
    if (sampleCtx) for (const asset of paletteAssets.length ? paletteAssets : subjects) {
      const bitmap = bitmaps.get(asset.url)
      if (!bitmap) continue
      sampleCtx.clearRect(0, 0, 24, 24); sampleCtx.drawImage(bitmap, 0, 0, 24, 24)
      const data = sampleCtx.getImageData(0, 0, 24, 24).data
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue
        const hex = `#${[data[i], data[i + 1], data[i + 2]].map(n => (Math.round(n / 51) * 51).toString(16).padStart(2, '0')).join('')}`
        colours.set(hex, (colours.get(hex) || 0) + 1)
      }
    }
    const swatches = [...colours].sort((a, b) => b[1] - a[1]).slice(0, 5)
    swatches.forEach(([hex], i) => {
      const y = mapY + 32 + i * 24
      fill(1244, y, 52, 19, hex)
      text(hex.toUpperCase(), 1304, y + 3, 115, {size: 12, bold: true})
    })

    const storyY = 70 + topHeight
    band(`5. MULTI-SHOT STORYBOARD · ${sheet.shots.length} CUTS`, 10, storyY, 1420)
    const shotWidth = 1420 / cutColumns
    start = 0
    sheet.shots.forEach((shot, i) => {
      const x = 10 + i % cutColumns * shotWidth, y = storyY + 31 + Math.floor(i / cutColumns) * 207
      const w = shotWidth - 6
      image(shot.frame?.url, x, y, w, 120, sheet.aspect === '16:9')
      fill(x + 4, y + 4, 28, 20, amber); fill(x + 32, y + 4, 79, 20, navy)
      text(String(i + 1).padStart(2, '0'), x + 9, y + 6, 20, {color: '#fff', bold: true})
      text(`${start}–${start + shot.duration}s`, x + 36, y + 7, 70, {size: 11, color: '#fff', bold: true})
      text(shot.title.toUpperCase(), x + 3, y + 126, w - 6, {size: 14, bold: true})
      text(shot.action, x + 3, y + 144, w - 6, {size: 11, lines: 2})
      text([shot.lens, shot.framing, shot.movement, transitionLabels[shot.transition]].filter(Boolean).join(' · '),
        x + 3, y + 174, w - 6, {size: 10, lines: 2, color: '#355268'})
      start += shot.duration
    })

    const footer = storyY + 35 + cutRows * 207
    band('6. LIGHTING / MOOD / STYLE NOTES · CINEMATIC DIRECTION', 10, footer, 1420)
    const lightingAssets = environments.length ? environments.slice(0, 3) : sheet.shots.flatMap(shot => shot.frame ? [{url: shot.frame.url, name: shot.title}] : []).slice(0, 3)
    lightingAssets.forEach((asset, i) => card(asset.url, asset.name, 10 + 158 * i, footer + 31, 152, 88, true))
    text(sheet.set_design || locations.join(' · '), 14, footer + 126, 462, {size: 12, lines: 3})
    const notes = [
      ['Lighting & Mood', [sheet.lighting, sheet.mood].filter(Boolean).join(' · ')],
      ['Visual Style & Camera', [sheet.visual_style, sheet.cinematography].filter(Boolean).join(' · ')],
      ['Continuity & Transitions', sheet.continuity],
    ] as const
    notes.forEach(([heading, body], i) => {
      const x = 490 + i * 315
      fill(x, footer + 31, 305, 22, '#f0e1bd')
      text(heading, x + 5, footer + 35, 294, {size: 14, bold: true})
      text(body, x + 5, footer + 59, 294, {size: 12, lines: 7})
    })
    return await new Promise<string>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('Could not encode the PNG')), 'image/png'))
  } finally {for (const bitmap of bitmaps.values()) bitmap.close()}
}
