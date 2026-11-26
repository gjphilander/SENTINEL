import { useEffect, useState } from 'react'
import { Copy, Film, MapPin } from 'lucide-react'
import { transitionLabels, videoDirection, type ProductionSheet, type Shot } from './smartShot'
import type { NamedReference } from './referenceSheets'
import { renderProductionSheet } from './productionSheetImage'
import { SidebarDialog } from '../Sidebar/SidebarPanels'

const compass = ['north-west', 'north', 'north-east', 'west', 'overhead', 'east', 'south-west', 'south', 'south-east']

function ReferenceStrip({images, label}: {images: NamedReference[]; label: string}) {
  if (!images.length) return <p className="text-sm text-stone-600">Uses the scene description.</p>
  return <div className="flex gap-2 overflow-x-auto pb-2">
    {images.map((image, index) => <figure key={image.path} className="w-28 shrink-0 sm:w-36">
      <a href={image.url} target="_blank" rel="noreferrer" aria-label={`Open ${label} reference ${index + 1}`}>
        <img src={image.url} alt={image.label || image.name} loading="lazy" className="aspect-[4/3] w-full rounded bg-stone-200 object-contain" />
      </a>
      <figcaption className="mt-1 truncate text-xs text-stone-700">{image.label || image.name}</figcaption>
    </figure>)}
  </div>
}

function CameraMap({shots}: {shots: Shot[]}) {
  const mapped = shots.map((shot, index) => ({shot, index})).filter(({shot}) => compass.includes(shot.camera_position || ''))
  if (!mapped.length) return null
  const locations = new Map<string, typeof mapped>()
  for (const cut of mapped) {
    const location = cut.shot.environment
    const group = locations.get(location)
    if (group) group.push(cut)
    else locations.set(location, [cut])
  }
  return <div className="grid gap-3 sm:grid-cols-2">
    {[...locations].map(([location, cuts]) => <figure key={location} className="rounded-lg border border-stone-300 p-2.5">
      <figcaption className="mb-2 flex items-start gap-1.5 text-xs font-medium"><MapPin size={13} className="mt-0.5 shrink-0" />{location}</figcaption>
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded bg-stone-300" aria-label="Schematic camera positions">
        {compass.map(position => <div key={position} className={`min-h-10 p-1 text-center ${position === 'overhead' ? 'bg-teal-100' : 'bg-stone-100'}`}>
          <div className="text-[10px] text-stone-600">{position === 'overhead' ? 'Set / overhead' : position.replace('-', ' ')}</div>
          {cuts.filter(({shot}) => shot.camera_position === position).map(({index, shot}) => <span key={index} title={shot.movement} className="m-0.5 inline-flex min-w-5 justify-center rounded bg-teal-900 px-1 text-[10px] font-bold text-white">{index + 1}</span>)}
        </div>)}
      </div>
    </figure>)}
  </div>
}

export function SmartShotProductionPreview({sheet}: {sheet: ProductionSheet}) {
  const [copyStatus, setCopyStatus] = useState('')
  const [size, setSize] = useState('3840x2160')
  const [customWidth, setCustomWidth] = useState(3840)
  const [customHeight, setCustomHeight] = useState(2160)
  const [png, setPng] = useState('')
  const [pngError, setPngError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [zoom, setZoom] = useState(100)
  const ready = sheet.shots.every(shot => shot.frame)
  useEffect(() => {
    if (!ready) return
    let active = true
    let url = ''
    const [width, height] = size === 'custom' ? [customWidth, customHeight] : size.split('x').map(Number)
    if (width < 1280 || width > 7680 || height < 720 || height > width) return
    void renderProductionSheet(sheet, width, height).then(result => {
      if (active) {url = result; setPng(result); setPngError('')}
      else URL.revokeObjectURL(result)
    }).catch(error => {if (active) setPngError(error.message)})
    return () => {active = false; if (url) URL.revokeObjectURL(url)}
  }, [sheet, ready, size, customWidth, customHeight])
  let cursor = 0
  const cuts = []
  for (const [index, shot] of sheet.shots.entries()) {
    cuts.push({shot, index, start: cursor})
    cursor += shot.duration
  }
  const prompt = cuts.map(({shot, index, start}) => (
    `Shot ${index + 1} · ${start}–${start + shot.duration}s · ${transitionLabels[shot.transition]}\n${videoDirection(sheet, shot)}`
  )).join('\n\n')

  return <div className="overflow-hidden rounded-2xl border border-stone-300 bg-[#f7f4ec] text-[#172b29]">
    <div className="border-b border-teal-950 bg-[#173a38] px-4 py-4 text-white sm:px-5">
      <h3 className="flex items-center gap-2 text-xl font-semibold"><Film size={20} /> Production sheet preview</h3>
      <p className="mt-1 text-xs text-teal-50">{sheet.aspect} · {sheet.resolution} video · {cursor}s · {sheet.imageModel.name} · {sheet.videoModel.name}</p>
    </div>
    <div className="grid gap-2 border-b border-stone-300 p-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label>Sheet size <select value={size} className="rounded border border-stone-400 bg-white px-2 py-1" onChange={event => setSize(event.target.value)}>
          <option value="1920x1080">Full HD</option><option value="2560x1440">QHD</option><option value="3840x2160">4K</option><option value="5120x2880">5K</option><option value="7680x4320">8K</option><option value="custom">Custom</option>
        </select></label>
        {size === 'custom' && <><label>Width <input className="w-24 border bg-white" type="number" min={1280} max={7680} value={customWidth} onChange={event => setCustomWidth(Number(event.target.value))} /></label><label>Height <input className="w-24 border bg-white" type="number" min={720} max={customWidth} value={customHeight} onChange={event => setCustomHeight(Number(event.target.value))} /></label></>}
        {ready && png && <><button type="button" className="underline" onClick={() => setExpanded(true)}>Full-screen preview</button><a className="underline" href={png} download="smart-shot-production-sheet.png">Download PNG</a></>}
      </div>
      {ready && png && <img src={png} alt="Consolidated four-section production sheet" className="w-full rounded border border-stone-300" />}
      {pngError && <p role="alert" className="text-sm text-red-800">{pngError}</p>}
      {expanded && ready && png && <SidebarDialog open title="Production sheet image" onClose={() => setExpanded(false)}>
        <div className="mb-2 flex gap-3 text-sm"><button type="button" onClick={() => setZoom(Math.max(50, zoom - 25))}>Zoom out</button><button type="button" onClick={() => setZoom(Math.min(300, zoom + 25))}>Zoom in</button><button type="button" onClick={() => setZoom(100)}>Fit to screen</button></div>
        <div className="overflow-auto"><img src={png} alt="Production sheet enlarged" style={{width: `${zoom}%`, maxWidth: 'none'}} /></div>
      </SidebarDialog>}
    </div>
    {sheet.visual_style && <div className="border-b border-stone-300 p-4 text-sm"><h4 className="mb-1 font-semibold">Visual direction</h4><p>{sheet.visual_style}</p></div>}
    <div className="grid gap-px border-b border-stone-300 bg-stone-300 lg:grid-cols-2">
      <section className="min-w-0 bg-[#f7f4ec] p-4">
        <h4 className="mb-3 text-base font-semibold">Section 1: Character Reference</h4>
        <ReferenceStrip images={[...(sheet.characterSheets || []), ...sheet.references.subject]} label="subject" />
      </section>
      <section className="grid min-w-0 gap-3 bg-[#f7f4ec] p-4">
        <h4 className="text-base font-semibold">Section 2: Environment / Set Design</h4>
        <ReferenceStrip images={sheet.references.environment} label="environment" />
        {sheet.set_design && <p className="text-sm">{sheet.set_design}</p>}
        <CameraMap shots={sheet.shots} />
      </section>
    </div>
    <section className="border-b border-stone-300 p-4">
      <h4 className="mb-3 text-base font-semibold">Section 3: Multi-Shot Storyboard</h4>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
        {cuts.map(({shot, index, start}) => <li key={index} className="overflow-hidden rounded-lg border border-stone-300 bg-white/65">
          {shot.frame ? <a href={shot.frame.url} target="_blank" rel="noreferrer" aria-label={`Open storyboard frame ${index + 1}`}>
            <img src={shot.frame.url} alt={`Storyboard frame ${index + 1}`} className="aspect-video w-full bg-stone-200 object-contain" />
          </a> : <div className="grid aspect-video place-items-center bg-stone-200 text-xs text-stone-700">Frame pending</div>}
          <div className="space-y-2 p-3 text-xs">
            <div className="flex items-start justify-between gap-2"><span className="font-semibold">{index + 1}. {shot.title}</span><span className="shrink-0 text-stone-600">{start}–{start + shot.duration}s</span></div>
            <p className="text-teal-900">{[shot.lens, shot.framing, shot.movement, transitionLabels[shot.transition]].filter(Boolean).join(' · ')}</p>
            <p>{shot.action}</p>
            {shot.blocking && <p className="text-stone-700">{shot.blocking}</p>}
          </div>
        </li>)}
      </ol>
    </section>
    <section className="border-b border-stone-300 p-4 text-sm">
      <h4 className="mb-2 text-base font-semibold">Section 4: Lighting / Mood / Style Notes</h4>
      <dl className="grid gap-2 sm:grid-cols-2">{[['Lighting', sheet.lighting], ['Mood keywords', sheet.mood], ['Style notes', sheet.visual_style], ['Cinematography notes', sheet.cinematography]].map(([label, value]) => value && <div key={label}><dt className="font-semibold">{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>
    <section className="p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-base font-semibold">Video prompt</h4>
        <button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-stone-400 px-3 py-1.5 text-xs font-semibold hover:bg-stone-200"
          onClick={async () => {
            try {await navigator.clipboard.writeText(prompt); setCopyStatus('Copied')}
            catch {setCopyStatus('Select the text to copy it.')}
          }}>
          <Copy size={14} /> Copy prompt
        </button>
      </div>
      <p role="status" className="text-xs">{copyStatus}</p>
      <pre tabIndex={0} className="max-h-60 overflow-auto whitespace-pre-wrap rounded border border-stone-300 bg-white/65 p-3 font-sans text-sm">{prompt}</pre>
    </section>
  </div>
}
