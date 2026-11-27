import { useId, useRef, useState } from 'react'
import { Copy, Plus } from 'lucide-react'
import { useStore } from '../../stores/useStore'

const buttonClass = 'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors'

/** Cycled across each prompt-library "Type" (category group) so every
 *  section reads as its own glowing color, matching the Dashboard's Quick
 *  Action cards — just without an icon, since these are text prompts. */
const TYPE_COLORS = [
  '#38bdf8', '#c026d3', '#2dd4bf', '#f59e0b', '#22d3ee', '#a855f7',
  '#ef4444', '#84cc16', '#ec4899', '#6366f1', '#14b8a6', '#eab308',
]

export type PromptLibraryGroup = {
  title: string
  entries: readonly (readonly [name: string, direction: string])[]
}

type PromptLibraryPanelProps = {
  title: string
  categoryLabel: string
  groups: readonly PromptLibraryGroup[]
  field: string
  instructions: string
  searchPlaceholder?: string
  formatPrompt?: (name: string, direction: string) => string
  insertIntoDraft: (draft: string, prompt: string, category: string) => string
}

export function PromptLibraryPanel({
  title, categoryLabel, groups, field, instructions, searchPlaceholder, formatPrompt, insertIntoDraft,
}: PromptLibraryPanelProps) {
  const titleId = useId()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [notice, setNotice] = useState({ text: '', error: false })
  const resultsRef = useRef<HTMLDivElement>(null)
  const query = search.trim().toLowerCase()
  const categories = category ? groups.filter(group => group.title === category) : groups
  const visibleGroups = query ? categories.map(group => ({
    ...group,
    entries: group.entries.filter(([name, direction]) =>
      [group.title, name, direction].some(value => value.toLowerCase().includes(query)),
    ),
  })).filter(group => group.entries.length > 0) : categories

  async function copyPrompt(name: string, prompt: string) {
    try {
      await navigator.clipboard.writeText(`${field} ${prompt}`)
      setNotice({ text: `Copied ${name}.`, error: false })
    } catch {
      setNotice({ text: 'Clipboard access was blocked. You can select and copy the prompt text.', error: true })
    }
  }

  function insertPrompt(name: string, prompt: string, category: string) {
    const { params, setParam } = useStore.getState()
    setParam('prompt', insertIntoDraft(params.prompt, prompt, category))
    setNotice({ text: `Added ${name} to the Studio prompt.`, error: false })
  }

  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-1 flex-col bg-bg-primary">
      <header className="border-b border-border bg-bg-secondary px-3 py-3 md:px-5">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={titleId} className="text-sm font-semibold text-text-primary">{title}</h2>
            <label className="flex min-w-0 items-center gap-2 text-xs text-text-secondary">
              {categoryLabel}
              <select
                value={category}
                onChange={event => {
                  setCategory(event.target.value)
                  resultsRef.current?.scrollTo({ top: 0 })
                }}
                className="min-w-0 max-w-full rounded-md border border-border bg-bg-tertiary px-2 py-1.5 text-xs text-text-primary"
              >
                <option value="">All types</option>
                {groups.map(group => <option key={group.title}>{group.title}</option>)}
              </select>
            </label>
          </div>
          {searchPlaceholder && (
            <input
              type="search"
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              value={search}
              onChange={event => {
                setSearch(event.target.value)
                resultsRef.current?.scrollTo({ top: 0 })
              }}
              className="mt-2 w-full rounded-md border border-border bg-bg-tertiary px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted sm:max-w-xs"
            />
          )}
          <p role="status" className={`mt-1 min-h-5 text-xs ${notice.error ? 'text-chip-red' : 'text-text-secondary'}`}>
            {notice.text || instructions}
          </p>
        </div>
      </header>
      <div ref={resultsRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-4 md:px-5">
        <div className="mx-auto max-w-6xl space-y-5">
          {visibleGroups.length === 0 && <p className="text-sm text-text-secondary">No prompts match your search.</p>}
          {visibleGroups.map(group => {
            // Keyed to the group's position in the full, unfiltered list so a
            // type keeps its own color even once search/category narrows
            // the page down to just that one section.
            const stableIndex = groups.findIndex(g => g.title === group.title)
            const color = TYPE_COLORS[(stableIndex < 0 ? 0 : stableIndex) % TYPE_COLORS.length]
            return (
              <section key={group.title}>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold" style={{ color }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
                  {group.title}
                </h3>
                <div className="grid gap-2 xl:grid-cols-2">
                  {group.entries.map(([name, direction]) => {
                    const prompt = formatPrompt ? formatPrompt(name, direction) : direction
                    return (
                      <article
                        key={name}
                        className="flex flex-col rounded-lg p-3"
                        style={{
                          background: `radial-gradient(circle at 15% 0%, color-mix(in srgb, ${color} 22%, transparent) 0%, transparent 65%), var(--color-bg-secondary)`,
                          border: `1px solid color-mix(in srgb, ${color} 45%, transparent)`,
                          boxShadow: `0 0 10px color-mix(in srgb, ${color} 18%, transparent)`,
                        }}
                      >
                        <h4 className="text-sm font-medium text-text-primary">{name}</h4>
                        <p className="mt-1 grow text-xs leading-relaxed text-text-secondary">{direction}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            aria-label={`Copy ${name}`}
                            onClick={() => void copyPrompt(name, prompt)}
                            className={`${buttonClass} border border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary`}
                          >
                            <Copy size={12} aria-hidden="true" /> Copy
                          </button>
                          <button
                            type="button"
                            aria-label={`Insert ${name} into Studio`}
                            onClick={() => insertPrompt(name, prompt, group.title)}
                            className={`${buttonClass} font-semibold text-white`}
                            style={{ background: `color-mix(in srgb, ${color} 55%, transparent)` }}
                          >
                            <Plus size={13} aria-hidden="true" /> Insert
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </section>
  )
}
