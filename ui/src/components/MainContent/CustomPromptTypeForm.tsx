import { useState, type FormEvent } from 'react'
import type { CustomPromptType } from '../../api/client'

type CustomPromptTypeFormProps = {
  id: string
  categories: readonly string[]
  initialCategory: string
  initialType?: CustomPromptType
  termsOnly: boolean
  onSave: (type: Omit<CustomPromptType, 'id'>) => Promise<void>
  onCancel: () => void
}

const fieldClass = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-bg-tertiary px-2.5 py-1.5 text-sm text-text-primary'

export function CustomPromptTypeForm({ id, categories, initialCategory, initialType, termsOnly, onSave, onCancel }: CustomPromptTypeFormProps) {
  const [category, setCategory] = useState(initialType?.category ?? initialCategory)
  const [name, setName] = useState(initialType?.name ?? '')
  const [direction, setDirection] = useState(initialType?.direction ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || !category || !name.trim() || !direction.trim()) return
    setSaving(true)
    setError('')
    try {
      await onSave({ category, name: name.trim(), direction: direction.trim() })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not save the custom type.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form id={id} aria-label={initialType ? 'Edit custom type' : 'Add custom type'} onSubmit={save} className="rounded-lg border border-border bg-bg-secondary p-3">
      <fieldset disabled={saving} className="min-w-0 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 text-xs text-text-secondary">
            Category
            <select autoFocus required value={category} onChange={event => setCategory(event.target.value)} className={fieldClass}>
              <option value="" disabled>Choose a category</option>
              {categories.map(title => <option key={title}>{title}</option>)}
            </select>
          </label>
          <label className="min-w-0 text-xs text-text-secondary">
            Type name
            <input required maxLength={120} value={name} onChange={event => setName(event.target.value)} className={fieldClass} />
          </label>
        </div>
        <label className="block text-xs text-text-secondary">
          {termsOnly ? 'Terms to avoid' : 'Prompt text'}
          <textarea
            required
            maxLength={12000}
            rows={3}
            value={direction}
            placeholder={termsOnly ? 'Separate terms with commas or line breaks' : undefined}
            onChange={event => setDirection(event.target.value)}
            className={`${fieldClass} resize-y placeholder:text-text-muted`}
          />
        </label>
        {error && <p role="alert" className="text-xs text-chip-red">{error}</p>}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!category || !name.trim() || !direction.trim()}
            className="rounded-md bg-accent-blue px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-blue-hover disabled:opacity-50"
          >
            {saving ? 'Saving…' : initialType ? 'Save changes' : 'Save custom type'}
          </button>
          <button type="button" onClick={onCancel} className="rounded-md border border-border px-3 py-1.5 text-xs text-text-secondary hover:bg-bg-hover">
            Cancel
          </button>
        </div>
      </fieldset>
    </form>
  )
}
