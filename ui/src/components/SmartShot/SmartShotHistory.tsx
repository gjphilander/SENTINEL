import { useState } from 'react'
import { getFileUrl } from '../../api/client'
import { SidebarDialog } from '../Sidebar/SidebarPanels'
import type { SmartShotEntry } from './smartShotLibrary'

const sections = ['Saved recipes', 'Generation history', 'Final videos'] as const
type Section = typeof sections[number]
const button = 'rounded-lg border border-border bg-bg-secondary px-3 py-2 text-sm font-medium hover:bg-bg-hover disabled:opacity-45'

export function SmartShotHistory({entries, busy, onOpen, onClose, onRefresh}: {
  entries: SmartShotEntry[]
  busy: boolean
  onOpen: (entry: SmartShotEntry) => void
  onClose: () => void
  onRefresh: () => void
}) {
  const [section, setSection] = useState<Section>('Generation history')
  const [playing, setPlaying] = useState<{id: string; file: string}>()
  const history = entries.filter(entry => entry.kind === 'history')
  const groups: Record<Section, SmartShotEntry[]> = {
    'Saved recipes': entries.filter(entry => entry.kind === 'recipe'),
    'Generation history': history,
    'Final videos': history.filter(entry => entry.sheet?.output),
  }

  return <SidebarDialog open title="Smart Shot history and recipes" onClose={onClose} variant="library">
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Smart Shot library views">
        {sections.map(label => <button key={label} type="button" aria-pressed={section === label}
          className={`${button} ${section === label ? 'border-accent-blue text-text-primary' : 'text-text-secondary'}`}
          onClick={() => {setSection(label); setPlaying(undefined)}}>{label} ({groups[label].length})</button>)}
        <button type="button" className={button} onClick={onRefresh}>Refresh</button>
      </div>
      {busy && <p className="text-xs text-text-secondary">You can play saved videos while the current job runs. Open another setup after it finishes.</p>}
      {!groups[section].length && <p className="text-sm text-text-secondary">
        {section === 'Saved recipes' ? 'Use Save recipe to keep a reusable setup.' : section === 'Final videos' ? 'Completed Smart Shot videos will appear here.' : 'Smart Shot saves your briefs and generation progress here.'}
      </p>}
      {groups[section].map(entry => {
        const sheet = entry.sheet
        const thumbnail = sheet?.shots.find(shot => shot.frame)?.frame?.url || entry.setup.references.subject[0]?.url
        const clips = sheet?.shots.flatMap((shot, i) => shot.video ? [{filename: shot.video, label: `Shot ${i + 1}`} ] : []) || []
        const selected = playing?.id === entry.id ? playing.file : undefined
        const playback = selected && sheet ? getFileUrl(selected, sheet.workspace) : undefined
        return <article key={entry.id} className="grid gap-3 rounded-xl border border-border bg-bg-primary p-3">
          <div className="flex items-start gap-3">
            {thumbnail && <img src={thumbnail} alt="" loading="lazy" className="h-16 w-24 shrink-0 rounded-md bg-bg-secondary object-contain" />}
            <div className="min-w-0 flex-1">
              <h3 className="break-words text-sm font-semibold text-text-primary">{entry.name}</h3>
              <p className="mt-1 text-xs text-text-secondary">
                {sheet?.output ? 'Finished video' : sheet ? `${sheet.shots.length} shots · ${clips.length} rendered` : entry.kind === 'recipe' ? 'Recipe' : 'Draft'} · {new Date(entry.updated).toLocaleString()}
              </p>
              {entry.setup.story && <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-xs text-text-secondary">{entry.setup.story}</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={button} disabled={busy} onClick={() => onOpen(entry)}>
              {entry.kind === 'recipe' ? 'Use recipe' : sheet ? 'Open production sheet' : 'Open draft'}
            </button>
            {sheet?.output && <button type="button" className={button} onClick={() => setPlaying({id: entry.id, file: sheet.output!})}>Play final video</button>}
            {sheet && section === 'Generation history' && clips.map(clip => <button key={clip.filename} type="button" className={button}
              onClick={() => setPlaying({id: entry.id, file: clip.filename})}>Play {clip.label}</button>)}
          </div>
          {playback && <div className="grid gap-2">
            <video key={playback} src={playback} controls autoPlay playsInline preload="metadata" className="max-h-80 w-full rounded-lg bg-black" />
            <a className="justify-self-start text-sm text-accent-blue underline" href={playback} target="_blank" rel="noreferrer">Open video in a new tab</a>
          </div>}
        </article>
      })}
    </div>
  </SidebarDialog>
}
