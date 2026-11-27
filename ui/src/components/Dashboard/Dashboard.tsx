import { useEffect, useId, useState, type ReactNode } from 'react'
import {
  X, LayoutDashboard, Bot, Clapperboard, Workflow, Scissors, Boxes, Globe,
  Sparkles, HardDrive, Settings, Zap, Activity, Gift, ArrowRight,
  FolderOpen, PlayCircle, Play, Wand2,
} from 'lucide-react'
import { useStore } from '../../stores/useStore'
import { GlobalQueuePopover } from '../GlobalQueuePopover'
import { fetchOutputs } from '../../api/client'
import { getVideoPosterUrl } from '../../lib/thumbnailCache'
import type { AppMode } from '../../types'

/** Latest output per workspace, just enough to render a real preview tile. */
type WorkspacePreview = { url: string; type: 'video' | 'image' | 'audio' }

/** One color for each of the six visible Recent Activity rows. */
const ACTIVITY_DOT_COLORS = [
  '#38bdf8', '#a855f7', '#a3e635', '#fb923c', '#2dd4bf', '#fb7185',
]

/** Compact relative time for the activity feed: "2h ago", "3d ago". */
function relativeTime(epochSeconds: number): string {
  const diff = Math.max(0, Date.now() / 1000 - epochSeconds)
  if (diff < 90) return 'just now'
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`
  return `${Math.floor(diff / (86400 * 30))}mo ago`
}

function DashboardWaves({ color, endColor = color, className }: {
  color: string; endColor?: string; className: string
}) {
  const gradientId = useId()
  const stroke = `url(#${gradientId})`

  return (
    <svg aria-hidden="true" viewBox="0 0 224 36" preserveAspectRatio="none" className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0" />
          <stop offset="50%" stopColor={color} stopOpacity="0.9" />
          <stop offset="100%" stopColor={endColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 22 Q 28 4 56 22 T 112 22 T 168 22 T 224 22" fill="none" stroke={stroke} strokeWidth="2.5" />
      <path d="M0 29 Q 28 15 56 29 T 112 29 T 168 29 T 224 29" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.5" />
    </svg>
  )
}

function DashboardPanel({ accent, children, className = '' }: {
  accent: string; children: ReactNode; className?: string
}) {
  return (
    <div
      className={`relative isolate rounded-2xl border bg-bg-secondary p-4 ${className}`}
      style={{ borderColor: `color-mix(in srgb, ${accent} 38%, var(--color-border))` }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
        style={{
          background: `radial-gradient(ellipse 85% 85% at 64% 110%, color-mix(in srgb, ${accent} 38%, transparent), transparent 85%),
            linear-gradient(145deg, color-mix(in srgb, ${accent} 15%, transparent), transparent 55%)`,
        }}
      >
        <DashboardWaves color={accent} className="absolute inset-x-0 -bottom-1 h-12 w-full opacity-75" />
      </div>
      {children}
    </div>
  )
}

/** A single circular stat gauge, drawn with a conic-gradient ring so it
 *  needs no extra SVG — matches the gauge style asked for in the reference
 *  dashboard mockup, wired to SENTINEL's real system-stats poll. */
function StatRing({ percent, color, label, value }: { percent: number; color: string; label: string; value: string }) {
  const pct = Math.max(0, Math.min(100, percent))
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className="relative h-[72px] w-[72px] rounded-full flex items-center justify-center shrink-0"
        style={{ background: `conic-gradient(${color} ${pct * 3.6}deg, var(--color-bg-tertiary) 0deg)` }}
      >
        <div className="h-[58px] w-[58px] rounded-full bg-[light-dark(var(--color-bg-secondary),#060d17)] flex items-center justify-center">
          <span className="text-[13px] font-semibold text-text-primary tabular-nums">{value}</span>
        </div>
      </div>
      <span className="text-[10px] uppercase tracking-wide text-text-muted text-center leading-tight">{label}</span>
    </div>
  )
}

function NavButton({ icon: Icon, label, active, onClick }: {
  icon: typeof LayoutDashboard; label: string; active?: boolean; onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2.5 px-3 py-2 rounded-full text-[13px] text-left transition-colors ${
        active
          ? 'text-white font-medium'
          : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
      }`}
      style={active ? {
        background: 'linear-gradient(90deg, var(--color-accent-blue), color-mix(in srgb, var(--color-accent-blue) 60%, transparent))',
        boxShadow: '0 0 10px color-mix(in srgb, var(--color-accent-blue) 90%, transparent), 0 0 24px color-mix(in srgb, var(--color-accent-blue) 65%, transparent)',
      } : undefined}
    >
      <Icon
        size={17}
        className="shrink-0"
        style={{
          filter: active
            ? 'drop-shadow(0 0 4px rgba(255,255,255,1)) drop-shadow(0 0 10px rgba(255,255,255,0.8))'
            : 'drop-shadow(0 0 3px color-mix(in srgb, var(--color-accent-blue) 95%, transparent)) drop-shadow(0 0 8px color-mix(in srgb, var(--color-accent-blue) 75%, transparent))',
        }}
      />
      <span className="truncate">{label}</span>
    </button>
  )
}

/**
 * SENTINEL's home dashboard — an at-a-glance landing screen inspired by the
 * project's own concept mockup, built entirely from real app state (no
 * invented features): live GPU/CPU/RAM/VRAM gauges, quick links into the
 * app's actual modes and panels, real workspaces, and the real recent
 * output history. Opened as a full-screen overlay (same convention as the
 * Storage Manager / LoRA Browser), not a replacement for the Studio view.
 */
export function Dashboard() {
  const open = useStore(s => s.dashboardHomeOpen)
  const setOpen = useStore(s => s.setDashboardHomeOpen)
  const setSidebarMode = useStore(s => s.setSidebarMode)
  const setSettingsOpen = useStore(s => s.setSettingsOpen)
  const setLoraBrowserOpen = useStore(s => s.setLoraBrowserOpen)
  const setRecipesOpen = useStore(s => s.setRecipesOpen)
  const setStorageDashboardOpen = useStore(s => s.setStorageDashboardOpen)
  const setWorldsOpen = useStore(s => s.setWorldsOpen)
  const worldsEnabled = useStore(s => s.servicesConfig?.worlds_enabled === true)
  const systemStats = useStore(s => s.systemStats)
  const loadSystemStats = useStore(s => s.loadSystemStats)
  const workspaces = useStore(s => s.workspaces)
  const activeWorkspace = useStore(s => s.activeWorkspace)
  const switchWorkspace = useStore(s => s.switchWorkspace)
  const outputs = useStore(s => s.outputs)
  const appVersion = useStore(s => s.systemConfig?.app_version)
  const modelsLoaded = useStore(s => s.modelsLoaded)
  const modelsLoading = useStore(s => s.modelsLoading)
  const modelsLoadError = useStore(s => s.modelsLoadError)
  const [previews, setPreviews] = useState<Record<string, WorkspacePreview | null>>({})

  // Poll the same /api/v1/system-stats endpoint the sidebar's hardware bar
  // uses, only while this screen is actually open.
  useEffect(() => {
    if (!open) return
    loadSystemStats()
    const id = setInterval(loadSystemStats, 2000)
    return () => clearInterval(id)
  }, [open, loadSystemStats])

  // One real thumbnail per workspace — its single most recent output,
  // fetched directly by name (independent of whichever workspace is
  // currently "active" in the gallery), not a placeholder icon.
  const workspaceNames = workspaces.map(w => w.name).join(',')
  useEffect(() => {
    if (!open || !workspaceNames) return
    let cancelled = false
    void (async () => {
      const entries = await Promise.all(workspaceNames.split(',').map(async name => {
        try {
          const { outputs: items } = await fetchOutputs(1, 0, { workspace: name })
          const first = items[0]
          return [name, first ? { url: first.url, type: first.type } : null] as const
        } catch {
          return [name, null] as const
        }
      }))
      if (!cancelled) setPreviews(Object.fromEntries(entries))
    })()
    return () => { cancelled = true }
  }, [open, workspaceNames])

  if (!open) return null

  const goMode = (mode: AppMode) => { setSidebarMode(mode); setOpen(false) }
  const openLoras = () => { setLoraBrowserOpen(true); setOpen(false) }
  const openRecipes = () => { setRecipesOpen(true); setOpen(false) }
  const openStorage = () => { setStorageDashboardOpen(true); setOpen(false) }
  const openWorlds = () => { setWorldsOpen(true); setOpen(false) }
  const openSettings = () => { setSettingsOpen(true); setOpen(false) }

  const gpu = systemStats?.gpu
  const ram = systemStats?.ram
  const cpu = systemStats?.cpu
  const statusOk = modelsLoaded && !modelsLoadError
  const statusLabel = modelsLoadError ? 'Reconnecting…' : modelsLoading || !modelsLoaded ? 'Starting…' : 'Ready'

  const recent = [...outputs].sort((a, b) => b.created_at - a.created_at).slice(0, 6)

  const navItems: Array<{ icon: typeof LayoutDashboard; label: string; active?: boolean; onClick: () => void }> = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true, onClick: () => {} },
    { icon: Bot, label: 'Director', onClick: () => goMode('director') },
    { icon: Clapperboard, label: 'Studio', onClick: () => goMode('studio') },
    { icon: Workflow, label: 'Smart Shot 2.0', onClick: () => goMode('smart-shot-2') },
    { icon: Scissors, label: 'Editor', onClick: () => goMode('editor') },
    { icon: Boxes, label: 'LoRA Browser', onClick: openLoras },
    ...(worldsEnabled ? [{ icon: Globe, label: 'Worlds', onClick: openWorlds }] : []),
    { icon: Sparkles, label: 'Recipes', onClick: openRecipes },
    { icon: HardDrive, label: 'System Monitor', onClick: openStorage },
    { icon: Settings, label: 'Settings', onClick: openSettings },
  ]

  const quickActions: Array<{ label: string; icon: typeof LayoutDashboard; color: string; onClick: () => void }> = [
    { label: 'Create New\nVideo', icon: Play, color: '#38bdf8', onClick: () => goMode('studio') },
    { label: 'Open Project', icon: Clapperboard, color: '#c026d3', onClick: () => goMode('editor') },
    { label: 'Manage\nAI Agents', icon: Bot, color: '#2dd4bf', onClick: () => goMode('director') },
    { label: 'Browse Assets', icon: Boxes, color: '#f59e0b', onClick: openLoras },
    { label: 'Run Workflow', icon: Settings, color: '#22d3ee', onClick: () => goMode('smart-shot-2') },
    { label: 'Explore Tools', icon: Wand2, color: '#a855f7', onClick: openRecipes },
  ]

  return (
    <div className="fixed inset-0 z-[60] flex bg-bg-primary text-text-primary">
      {/* Nav rail — SENTINEL's own real destinations, not the app's studio sidecar. */}
      <aside className="hidden md:flex w-56 shrink-0 flex-col bg-[light-dark(var(--color-bg-primary),#040811)]">
        {/* Header — real logo badge, glow bookends the footer below */}
        <div className="relative flex flex-col items-center gap-1 overflow-hidden px-4 pb-5 pt-6 text-center">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-24"
            style={{ background: 'radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--color-accent-blue) 30%, transparent) 0%, transparent 70%)' }}
          />
          <img src="/sentinel-logo-badge.png" alt="SENTINEL" className="relative h-14 w-14 select-none" />
          <span className="relative mt-1 text-base font-bold tracking-tight">SENTINEL</span>
          <span className="relative text-[10px] italic text-text-muted">Intelligence that never loses sight.</span>
          <div
            className="absolute inset-x-3 bottom-0 h-px"
            style={{ background: 'linear-gradient(90deg, transparent, var(--color-accent-blue), transparent)' }}
          />
        </div>

        <nav className="flex-1 overflow-y-auto py-2 flex flex-col gap-0.5 px-2">
          {navItems.map(item => <NavButton key={item.label} {...item} />)}
        </nav>

        {/* Footer — mirrors the header's glow + centered layout */}
        <div className="relative flex flex-col items-center gap-1 overflow-hidden px-4 pb-5 pt-4 text-center">
          <div
            className="absolute inset-x-3 top-0 h-px"
            style={{ background: 'linear-gradient(90deg, transparent, var(--color-accent-blue), transparent)' }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
            style={{ background: 'radial-gradient(circle at 50% 100%, color-mix(in srgb, var(--color-accent-blue) 25%, transparent) 0%, transparent 70%)' }}
          />
          <span className="relative text-[11px] font-bold text-accent-blue">Version {appVersion || '1.0.0'}</span>
          <span className="relative text-[10px] italic text-text-muted">Evolving. Always.</span>
          <DashboardWaves color="var(--color-accent-blue)" endColor="#a855f7" className="relative mt-2 h-8 w-full" />
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="flex items-center gap-3 px-4 md:px-6 py-3 border-b border-border shrink-0">
          <span className={`h-2 w-2 rounded-full shrink-0 ${statusOk ? 'bg-emerald-500' : 'bg-indicator-warning animate-pulse'}`} />
          <span className="text-[13px] font-medium whitespace-nowrap">SENTINEL {statusOk ? 'Online' : 'Connecting'}</span>
          <span className="text-text-muted text-[12px] hidden sm:inline">· {statusLabel}</span>
          <div className="ml-auto flex items-center gap-1">
            <GlobalQueuePopover iconSize={18} panelAlign="header-edge" />
            <button onClick={openSettings} title="Settings"
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors">
              <Settings size={16} />
            </button>
            <button onClick={() => setOpen(false)} title="Close dashboard"
              className="p-1.5 rounded-lg hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors">
              <X size={16} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col gap-4">
          {/* Hero + system overview */}
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
            <div className="relative overflow-hidden rounded-2xl border border-border min-h-[160px] md:min-h-[200px] bg-bg-primary">
              <img
                src="/dashboard-hero.png"
                alt="SENTINEL — Intelligence that never loses sight."
                className="absolute inset-0 h-full w-full object-cover select-none"
              />
            </div>
            <div
              className="rounded-2xl border border-border p-4 flex flex-col gap-3"
              style={{ background: 'linear-gradient(155deg, light-dark(var(--color-bg-secondary), #071422), light-dark(var(--color-bg-primary), #03060c) 78%)' }}
            >
              <div className="flex items-center gap-2 text-[12px] font-medium text-text-secondary">
                <Activity size={14} /> System Overview
              </div>
              <div className="grid grid-cols-2 gap-2">
                <StatRing percent={cpu?.percent ?? 0} color="#22c55e" label="CPU" value={`${Math.round(cpu?.percent ?? 0)}%`} />
                <StatRing percent={ram?.percent ?? 0} color="#3b82f6" label="Memory" value={`${Math.round(ram?.percent ?? 0)}%`} />
                <StatRing percent={gpu?.available ? gpu.percent : 0} color="#a855f7" label="GPU" value={gpu?.available ? `${Math.round(gpu.percent)}%` : '—'} />
                <StatRing percent={gpu?.available ? gpu.vram_percent : 0} color="#f97316" label="VRAM" value={gpu?.available ? `${Math.round(gpu.vram_percent)}%` : '—'} />
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <DashboardPanel accent="#38bdf8">
            <div className="flex items-center gap-2 text-[12px] font-medium text-text-secondary mb-3">
              <Zap size={14} /> Quick Actions
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {quickActions.map(a => (
                <button
                  key={a.label}
                  onClick={a.onClick}
                  className="relative flex flex-col items-center justify-start gap-2 rounded-xl p-4 pb-10 min-h-[128px] text-center text-white transition-transform hover:-translate-y-0.5"
                  style={{
                    background: `radial-gradient(circle at 50% 8%, color-mix(in srgb, ${a.color} 40%, transparent) 0%, transparent 70%), var(--color-bg-tertiary)`,
                    border: `1px solid color-mix(in srgb, ${a.color} 65%, transparent)`,
                    boxShadow: `0 0 14px color-mix(in srgb, ${a.color} 30%, transparent), inset 0 0 18px color-mix(in srgb, ${a.color} 12%, transparent)`,
                  }}
                >
                  <a.icon size={28} strokeWidth={1.6} style={{ color: a.color, filter: `drop-shadow(0 0 6px color-mix(in srgb, ${a.color} 70%, transparent))` }} className="mt-1" />
                  <span className="text-[13px] font-semibold leading-tight whitespace-pre-line">{a.label}</span>
                  <span
                    className="absolute bottom-3 right-3 flex h-7 w-7 items-center justify-center rounded-full"
                    style={{ border: `1px solid color-mix(in srgb, ${a.color} 65%, transparent)` }}
                  >
                    <ArrowRight size={13} />
                  </span>
                </button>
              ))}
            </div>
          </DashboardPanel>

          {/* Workspaces + recent activity */}
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
            <DashboardPanel accent="#2dd4bf">
              <div className="flex items-center gap-2 text-[12px] font-medium text-text-secondary mb-3">
                <FolderOpen size={14} /> Your Workspaces
              </div>
              {workspaces.length === 0 ? (
                <p className="text-[12px] text-text-muted">No workspaces yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {workspaces.map(w => {
                    const preview = previews[w.name]
                    const thumbUrl = preview?.type === 'video' ? (getVideoPosterUrl(preview.url, 480) ?? preview.url)
                      : preview?.type === 'image' ? preview.url
                      : null
                    return (
                      <button
                        key={w.name}
                        onClick={() => { switchWorkspace(w.name); goMode('studio') }}
                        className={`flex flex-col gap-2 rounded-xl border p-3 text-left transition-colors ${
                          w.name === activeWorkspace ? 'border-accent-blue bg-accent-blue/10' : 'border-border hover:bg-bg-hover'
                        }`}
                      >
                        <div className="h-16 rounded-lg overflow-hidden flex items-center justify-center bg-bg-tertiary">
                          {thumbUrl
                            ? <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
                            : <PlayCircle size={22} className="text-text-muted" />}
                        </div>
                        <span className="text-[12px] font-medium truncate">{w.name}</span>
                        <span className="text-[10px] text-text-muted">{w.file_count ?? 0} files</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </DashboardPanel>
            <DashboardPanel accent="#a855f7" className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-[12px] font-medium text-text-secondary">
                <Activity size={14} /> Recent Activity
              </div>
              {recent.length === 0 ? (
                <p className="text-[12px] text-text-muted">Nothing generated yet.</p>
              ) : recent.map((o, i) => {
                const dotColor = ACTIVITY_DOT_COLORS[i % ACTIVITY_DOT_COLORS.length]
                return (
                  <div key={o.id ?? o.url} className="flex items-center gap-2 text-[12px]">
                    <span
                      className="size-4 rounded-full shrink-0"
                      style={{ background: dotColor, boxShadow: `0 0 6px ${dotColor}` }}
                    />
                    <span className="truncate flex-1 text-text-secondary">{o.name}</span>
                    <span className="text-[10px] text-text-muted shrink-0">{relativeTime(o.created_at)}</span>
                  </div>
                )
              })}
            </DashboardPanel>
          </div>

          {/* What's new + quote */}
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
            <DashboardPanel accent="#f59e0b" className="flex items-start gap-3">
              <Gift size={20} className="text-accent-blue shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2 text-[12px] font-medium text-text-secondary mb-1">
                  <span className="px-1.5 py-0.5 rounded bg-accent-blue/15 text-accent-blue text-[10px] font-semibold">
                    v{appVersion || '1.0.0'}
                  </span>
                  What's New
                </div>
                <p className="text-[12px] text-text-secondary">
                  First release of SENTINEL as its own independent project — rebranded UI, default theme,
                  and its own update channel, carrying every feature forward.
                </p>
              </div>
            </DashboardPanel>
            <figure className="relative isolate flex min-h-[142px] min-w-0 items-center overflow-hidden rounded-2xl border border-[#5875ae] bg-[#071225] px-10 py-10 sm:pl-12">
              <img
                src="/dashboard-quote.webp"
                alt=""
                className="pointer-events-none absolute inset-0 -z-20 size-full select-none object-cover object-right"
              />
              <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[#051023]/85 via-[#051023]/25 to-transparent" />
              <span aria-hidden="true" className="absolute top-3 left-4 font-serif text-[64px] leading-none text-[#9bbaf3]/40">“</span>
              <span aria-hidden="true" className="absolute top-3 right-4 font-serif text-[64px] leading-none text-[#b6b7ed]/45">”</span>
              <div className="max-w-[min(100%,16rem)] pr-3 text-slate-50 sm:pr-0">
                <blockquote className="text-[15px] leading-snug font-medium italic [text-shadow:0_1px_3px_#041023]">
                  “Dream it. Build it. Create it.”
                </blockquote>
                <span className="mt-2.5 block text-[12px]">— SENTINEL</span>
              </div>
            </figure>
          </div>
        </main>
      </div>
    </div>
  )
}
