import { useEffect, useState } from 'react'
import { fetchOutputs, type ApiOutput } from '../../api/client'
import { SidebarDialog } from '../Sidebar/SidebarPanels'

const pageSize = 30
const control = 'rounded-lg border border-border bg-bg-secondary px-3 py-2 text-sm disabled:opacity-45'

export function SavedImagePicker({remaining, onSelect, onClose}: {
  remaining: number
  onSelect: (images: ApiOutput[]) => Promise<void>
  onClose: () => void
}) {
  const [source, setSource] = useState('__all__')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [results, setResults] = useState<ApiOutput[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [selected, setSelected] = useState<ApiOutput[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError('')
      void fetchOutputs(pageSize, page * pageSize, {workspace: source, search: query.trim(), mediaFilter: 'images'}).then(data => {
        if (!current) return
        setResults(data.outputs)
        setHasMore((page + 1) * pageSize < data.total)
      }).catch(error => {
        if (current) {
          setResults([])
          setHasMore(false)
          setError(error.message)
        }
      }).finally(() => {if (current) setLoading(false)})
    }, 200)
    return () => {current = false; window.clearTimeout(timer)}
  }, [source, query, page])

  async function addSelection() {
    setSaving(true)
    setError('')
    try {
      await onSelect(selected)
      onClose()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not add the selected images')
    } finally {
      setSaving(false)
    }
  }

  return <SidebarDialog open title="Choose saved reference images" variant="library" onClose={() => {if (!saving) onClose()}}
    footer={<button type="button" className={control} disabled={saving || !selected.length} onClick={() => void addSelection()}>
      {saving ? 'Adding images…' : `Add selected (${selected.length})`}
    </button>}>
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select className={control} aria-label="Image library" value={source} onChange={event => {setPage(0); setSource(event.target.value)}}>
          <option value="__all__">Maestro gallery</option>
          <option value="__uploads__">Uploads</option>
        </select>
        <input className={`${control} flex-1`} aria-label="Search saved images" placeholder="Search images…" value={query}
          onChange={event => {setPage(0); setQuery(event.target.value)}} />
      </div>
      {error && <p role="alert" className="text-sm text-indicator-error">{error}</p>}
      {loading ? <p role="status" className="text-sm text-text-secondary">Loading images…</p> : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {results.map(image => {
            const picked = selected.some(item => item.url === image.url)
            return <button key={image.url} className={`min-w-0 overflow-hidden rounded-lg border text-left disabled:opacity-50 ${picked ? 'border-accent-blue' : 'border-border'}`}
              type="button" aria-pressed={picked} disabled={saving || (!picked && selected.length >= remaining)}
              onClick={() => setSelected(current => picked ? current.filter(item => item.url !== image.url) : [...current, image])}>
              <img src={image.url} alt="" loading="lazy" className="aspect-video w-full object-contain" />
              <span className="block truncate px-2 py-1 text-xs" title={image.name}>{image.name}</span>
            </button>
          })}
          {!results.length && !error && <p className="col-span-full text-sm text-text-secondary">No matching images.</p>}
        </div>
      )}
      {(page > 0 || hasMore) && <div className="flex gap-2">
        <button type="button" className={control} disabled={!page || loading} onClick={() => setPage(page - 1)}>Previous</button>
        <button type="button" className={control} disabled={!hasMore || loading} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
    </div>
  </SidebarDialog>
}
