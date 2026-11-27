import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { deleteCustomPromptType, fetchCustomPromptTypes, saveCustomPromptType, type CustomPromptType, type PromptLibrary } from '../../api/client'
import { useStore } from '../../stores/useStore'
import { CustomPromptTypeForm } from './CustomPromptTypeForm'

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
  library: PromptLibrary
  title: string
  categoryLabel: string
  groups: readonly PromptLibraryGroup[]
  field?: string
  instructions: string
  insertIntoClips?: boolean
  insertUnavailableReason?: string
  searchPlaceholder: string
  formatPrompt?: (name: string, direction: string) => string
  insertIntoDraft: (draft: string, prompt: string, category: string) => string
}

export function PromptLibraryPanel({
  library, title, categoryLabel, groups, field, instructions, insertIntoClips, insertUnavailableReason,
  searchPlaceholder, formatPrompt, insertIntoDraft,
}: PromptLibraryPanelProps) {
  const titleId = useId()
  const formId = useId()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [notice, setNotice] = useState({ text: '', error: false })
  const [customTypes, setCustomTypes] = useState<CustomPromptType[]>([])
  const [customTypesStatus, setCustomTypesStatus] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [form, setForm] = useState<CustomPromptType | 'new' | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const resultsRef = useRef<HTMLDivElement>(null)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const formTriggerRef = useRef<HTMLButtonElement | null>(null)
  const changesDuringLoad = useRef<Map<number, CustomPromptType | null> | null>(null)
  const editedType = form && form !== 'new' ? form : undefined

  useEffect(() => {
    let active = true
    const changes = new Map<number, CustomPromptType | null>()
    changesDuringLoad.current = changes
    fetchCustomPromptTypes(library).then(types => {
      if (!active) return
      const loaded = new Map(types.map(type => [type.id, type]))
      // Mutations can finish while the list request is still in flight.
      for (const [id, type] of changes) {
        if (type) loaded.set(id, type)
        else loaded.delete(id)
      }
      changesDuringLoad.current = null
      setCustomTypes([...loaded.values()].sort((left, right) => right.id - left.id))
      setCustomTypesStatus('loaded')
    }, () => {
      if (!active) return
      changesDuringLoad.current = null
      setCustomTypesStatus('error')
    })
    return () => {
      active = false
      changesDuringLoad.current = null
    }
  }, [library, loadAttempt])

  const allGroups = useMemo(() => groups.map((group, index) => ({
    title: group.title,
    color: TYPE_COLORS[index % TYPE_COLORS.length],
    entries: [
      ...customTypes.filter(type => type.category === group.title).map(type => ({
        key: `custom-${type.id}`, name: type.name, direction: type.direction, customType: type,
      })),
      ...group.entries.map(([name, direction]) => ({ key: `built-in-${name}`, name, direction, customType: null })),
    ],
  })), [groups, customTypes])
  const query = search.trim().toLowerCase()
  const categories = category ? allGroups.filter(group => group.title === category) : allGroups
  const visibleGroups = query ? categories.map(group => ({
    ...group,
    entries: group.entries.filter(({ name, direction }) =>
      [group.title, name, direction].some(value => value.toLowerCase().includes(query)),
    ),
  })).filter(group => group.entries.length > 0) : categories

  function openForm(type: CustomPromptType | 'new', trigger: HTMLButtonElement) {
    formTriggerRef.current = trigger
    setForm(type)
    resultsRef.current?.scrollTo({ top: 0 })
  }

  function closeForm() {
    setForm(null)
    if (formTriggerRef.current?.isConnected) formTriggerRef.current.focus()
    else addButtonRef.current?.focus()
  }

  async function saveType(type: Omit<CustomPromptType, 'id'>) {
    const existing = allGroups.find(group => group.title === type.category)?.entries
    if (existing?.some(entry => (!editedType || entry.customType?.id !== editedType.id)
      && entry.name.toLowerCase() === type.name.toLowerCase())) {
      throw new Error('This category already has a type with that name.')
    }
    const saved = await saveCustomPromptType(library, type, editedType?.id)
    changesDuringLoad.current?.set(saved.id, saved)
    setCustomTypes(current => [saved, ...current.filter(type => type.id !== saved.id)]
      .sort((left, right) => right.id - left.id))
    setCategory(saved.category)
    setSearch('')
    setNotice({ text: `Saved ${saved.name} in ${saved.category}.`, error: false })
    resultsRef.current?.scrollTo({ top: 0 })
    setForm(current => current === form ? null : current)
    addButtonRef.current?.focus()
  }

  async function deleteType(type: CustomPromptType) {
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteCustomPromptType(library, type.id)
      changesDuringLoad.current?.set(type.id, null)
      setCustomTypes(current => current.filter(entry => entry.id !== type.id))
      setDeleteTarget(null)
      setNotice({ text: `Deleted ${type.name}.`, error: false })
      addButtonRef.current?.focus({ preventScroll: true })
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete the custom type.')
    } finally {
      setDeleting(false)
    }
  }

  async function copyPrompt(name: string, prompt: string) {
    try {
      await navigator.clipboard.writeText(field ? `${field} ${prompt}` : prompt)
      setNotice({ text: `Copied ${name}.`, error: false })
    } catch {
      setNotice({ text: 'Clipboard access was blocked. You can select and copy the prompt text.', error: true })
    }
  }

  function insertPrompt(name: string, prompt: string, category: string) {
    const { params, setParam, clips, singlePromptMode, setClipPrompt } = useStore.getState()
    const draftLabel = insertIntoClips ? 'clip prompts' : 'Studio prompt'
    let changed = false
    if (insertIntoClips) {
      const targets = singlePromptMode ? clips.slice(0, 1) : clips
      targets.forEach((clip, index) => {
        const next = insertIntoDraft(clip.prompt, prompt, category)
        if (next === clip.prompt) return
        setClipPrompt(index, next)
        changed = true
      })
    } else {
      const next = insertIntoDraft(params.prompt, prompt, category)
      if (next !== params.prompt) {
        setParam('prompt', next)
        changed = true
      }
    }
    setNotice({
      text: changed ? `Added ${name} to the ${draftLabel}.` : `${name} is already in the ${draftLabel}.`,
      error: false,
    })
  }

  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-1 flex-col">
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
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              type="search"
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              value={search}
              onChange={event => {
                setSearch(event.target.value)
                resultsRef.current?.scrollTo({ top: 0 })
              }}
              className="min-w-0 flex-1 rounded-md border border-border bg-bg-tertiary px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted sm:max-w-xs"
            />
            <button
              ref={addButtonRef}
              type="button"
              aria-controls={form === 'new' ? formId : undefined}
              aria-expanded={form === 'new'}
              onClick={event => openForm('new', event.currentTarget)}
              className={`${buttonClass} shrink-0 border border-border text-text-primary hover:bg-bg-hover`}
            >
              <Plus size={13} aria-hidden="true" /> Add custom type
            </button>
          </div>
          {customTypesStatus === 'error' && (
            <p className="mt-1 flex flex-wrap gap-2 text-xs text-chip-red">
              Could not load custom types.
              <button type="button" className="underline" onClick={() => {
                setCustomTypesStatus('loading')
                setLoadAttempt(attempt => attempt + 1)
              }}>Retry</button>
            </p>
          )}
          <p role="status" className={`mt-1 min-h-5 text-xs ${notice.error ? 'text-chip-red' : 'text-text-secondary'}`}>
            {notice.text || insertUnavailableReason || instructions}
          </p>
          {notice.text && insertUnavailableReason && (
            <p className="text-xs text-text-secondary">{insertUnavailableReason}</p>
          )}
        </div>
      </header>
      <div ref={resultsRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-4 md:px-5">
        <div className="mx-auto max-w-6xl space-y-5">
          {form && <CustomPromptTypeForm
            key={editedType?.id ?? 'new'}
            id={formId}
            categories={groups.map(group => group.title)}
            initialCategory={category}
            initialType={editedType}
            termsOnly={library === 'negative-prompts'}
            onSave={saveType}
            onCancel={closeForm}
          />}
          {visibleGroups.length === 0 && <p className="text-sm text-text-secondary">No prompts match your search.</p>}
          {visibleGroups.map(group => {
            const color = group.color
            return (
              <section key={group.title}>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold" style={{ color }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
                  {group.title}
                </h3>
                <div className="grid gap-2 xl:grid-cols-2">
                  {group.entries.map(({ key, name, direction, customType }) => {
                    const prompt = formatPrompt ? formatPrompt(name, direction) : direction
                    const confirmingDelete = customType !== null && customType.id === deleteTarget
                    const editing = customType !== null && customType.id === editedType?.id
                    return (
                      <article
                        key={key}
                        className="flex min-w-0 flex-col rounded-lg p-3"
                        style={{
                          background: `radial-gradient(circle at 15% 0%, color-mix(in srgb, ${color} 22%, transparent) 0%, transparent 65%), var(--color-bg-secondary)`,
                          border: `1px solid color-mix(in srgb, ${color} 45%, transparent)`,
                          boxShadow: `0 0 10px color-mix(in srgb, ${color} 18%, transparent)`,
                        }}
                      >
                        <h4 className="wrap-anywhere text-sm font-medium text-text-primary">{name}</h4>
                        <p className="mt-1 grow wrap-anywhere whitespace-pre-wrap text-xs leading-relaxed text-text-secondary">{direction}</p>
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
                            aria-label={`Insert ${name} into ${insertIntoClips ? 'clip prompts' : 'Studio'}`}
                            disabled={Boolean(insertUnavailableReason)}
                            onClick={() => insertPrompt(name, prompt, group.title)}
                            className={`${buttonClass} font-semibold text-white disabled:opacity-50`}
                            style={{ background: `color-mix(in srgb, ${color} 55%, transparent)` }}
                          >
                            <Plus size={13} aria-hidden="true" /> Insert
                          </button>
                          {customType && (
                            <div className="flex flex-wrap gap-2 sm:ml-auto">
                              <button
                                type="button"
                                aria-label={`Edit ${name}`}
                                aria-expanded={editing}
                                aria-controls={editing ? formId : undefined}
                                disabled={confirmingDelete && deleting}
                                onClick={event => {
                                  if (confirmingDelete) setDeleteTarget(null)
                                  openForm(customType, event.currentTarget)
                                }}
                                className={`${buttonClass} border border-border text-text-secondary hover:bg-bg-hover disabled:opacity-50`}
                              >
                                <Pencil size={12} aria-hidden="true" /> Edit
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${name}`}
                                aria-expanded={confirmingDelete}
                                disabled={deleting || editing}
                                onClick={() => {
                                  setDeleteTarget(customType.id)
                                  setDeleteError('')
                                }}
                                className={`${buttonClass} border border-border text-chip-red hover:bg-bg-hover disabled:opacity-50`}
                              >
                                <Trash2 size={12} aria-hidden="true" /> Delete
                              </button>
                            </div>
                          )}
                        </div>
                        {customType && confirmingDelete && (
                          <div className="mt-2 space-y-2 rounded-md border border-border bg-bg-tertiary p-2">
                            <p className="wrap-anywhere text-xs text-text-primary">Delete {name}?</p>
                            {deleteError && <p role="alert" className="text-xs text-chip-red">{deleteError}</p>}
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                aria-label={`Confirm delete ${name}`}
                                disabled={deleting}
                                onClick={() => void deleteType(customType)}
                                className={`${buttonClass} bg-red-700 text-white hover:bg-red-800 disabled:opacity-50`}
                              >
                                {deleting ? 'Deleting…' : 'Delete type'}
                              </button>
                              <button
                                type="button"
                                aria-label={`Cancel delete ${name}`}
                                disabled={deleting}
                                onClick={() => setDeleteTarget(null)}
                                className={`${buttonClass} border border-border text-text-secondary hover:bg-bg-hover disabled:opacity-50`}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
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
