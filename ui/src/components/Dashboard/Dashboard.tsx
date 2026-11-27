import { useEffect } from 'react'
import {
  X, Eye, LayoutDashboard, Bot, Clapperboard, Workflow, Scissors, Boxes, Globe,
  Sparkles, HardDrive, Settings, Zap, Activity, Gift, Quote, ArrowRight,
  FolderOpen, PlayCircle,
} from 'lucide-react'
import { useStore } from '../../stores/useStore'
import { GlobalQueuePopover } from '../GlobalQueuePopover'
import type { AppMode } from '../../types'

/** Compact relative time for the activity feed: "2h ago", "3d ago". */
function relativeTime(epochSeconds: number): string {
  const diff = Math.max(0, Date.now() / 1000 - epochSeconds)
  if (diff < 90) return 'just now'
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`
  return `${Math.floor(diff / (86400 * 30))}mo ago`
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
        <div className="h-[58px] w-[58px] rounded-full bg-bg-secondary flex items-center justify-center">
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
      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-left transition-colors ${
        active
          ? 'bg-accent-blue/15 text-accent-blue font-medium'
          : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
      }`}
    >
      <Icon size={16} className="shrink-0" />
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

  // Poll the same /api/v1/system-stats endpoint the sidebar's hardware bar
  // uses, only while this screen is actually open.
  useEffect(() => {
    if (!open) return
    loadSystemStats()
    const id = setInterval(loadSystemStats, 2000)
    return () => clearInterval(id)
  }, [open, loadSystemStats])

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

  const quickActions: Array<{ label: string; icon: typeof LayoutDashboard; from: string; to: string; onClick: () => void }> = [
    { label: 'New Video', icon: Clapperboard, from: '#2563eb', to: '#1d4ed8', onClick: () => goMode('studio') },
    { label: 'Open Director', icon: Bot, from: '#c026d3', to: '#86198f', onClick: () => goMode('director') },
    { label: 'Browse LoRAs', icon: Boxes, from: '#059669', to: '#047857', onClick: openLoras },
    { label: 'Smart Shot', icon: Workflow, from: '#d97706', to: '#b45309', onClick: () => goMode('smart-shot-2') },
    { label: 'Open Editor', icon: Scissors, from: '#0d9488', to: '#0f766e', onClick: () => goMode('editor') },
    { label: 'Recipes', icon: Sparkles, from: '#9333ea', to: '#7e22ce', onClick: openRecipes },
  ]

  return (
    <div className="fixed inset-0 z-[60] flex bg-bg-primary text-text-primary">
      {/* Nav rail — SENTINEL's own real destinations, not the app's studio sidecar. */}
      <aside className="hidden md:flex w-56 shrink-0 flex-col border-r border-border bg-bg-secondary">
        <div className="px-4 py-5 flex flex-col gap-1 border-b border-border">
          <div className="flex items-center gap-2">
            <Eye size={22} className="text-accent-blue" />
            <span className="text-base font-bold tracking-tight">SENTINEL</span>
          </div>
          <span className="text-[10px] text-text-muted">Intelligence that never loses sight.</span>
        </div>
        <nav className="flex-1 overflow-y-auto py-2 flex flex-col gap-0.5 px-2">
          {navItems.map(item => <NavButton key={item.label} {...item} />)}
        </nav>
        <div className="px-4 py-3 border-t border-border flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-accent-blue">Version {appVersion || '1.0.0'}</span>
          <span className="text-[10px] text-text-muted">Evolving. Always.</span>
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
                className="h-full w-full object-cover select-none"
              />
            </div>
            <div className="rounded-2xl border border-border p-4 flex flex-col gap-3 bg-bg-secondary">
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
          <div className="rounded-2xl border border-border p-4 bg-bg-secondary">
            <div className="flex items-center gap-2 text-[12px] font-medium text-text-secondary mb-3">
              <Zap size={14} /> Quick Actions
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {quickActions.map(a => (
                <button
                  key={a.label}
                  onClick={a.onClick}
                  className="relative flex flex-col items-start gap-2.5 rounded-xl p-4 pb-10 min-h-[112px] text-left text-white transition-transform hover:-translate-y-0.5 shadow-sm"
                  style={{ background: `linear-gradient(135deg, ${a.from}, ${a.to})` }}
                >
                  <a.icon size={28} strokeWidth={1.75} className="opacity-95" />
                  <span className="text-[13px] font-semibold leading-tight">{a.label}</span>
                  <span className="absolute bottom-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
                    <ArrowRight size={14} />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Workspaces + recent activity */}
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
            <div className="rounded-2xl border border-border p-4 bg-bg-secondary">
              <div className="flex items-center gap-2 text-[12px] font-medium text-text-secondary mb-3">
                <FolderOpen size={14} /> Your Workspaces
              </div>
              {workspaces.length === 0 ? (
                <p className="text-[12px] text-text-muted">No workspaces yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {workspaces.map(w => (
                    <button
                      key={w.name}
                      onClick={() => { switchWorkspace(w.name); goMode('studio') }}
                      className={`flex flex-col gap-2 rounded-xl border p-3 text-left transition-colors ${
                        w.name === activeWorkspace ? 'border-accent-blue bg-accent-blue/10' : 'border-border hover:bg-bg-hover'
                      }`}
                    >
                      <div className="h-16 rounded-lg flex items-center justify-center bg-bg-tertiary">
                        <PlayCircle size={22} className="text-text-muted" />
                      </div>
                      <span className="text-[12px] font-medium truncate">{w.name}</span>
                      <span className="text-[10px] text-text-muted">{w.file_count ?? 0} files</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-2xl border border-border p-4 bg-bg-secondary flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-[12px] font-medium text-text-secondary">
                <Activity size={14} /> Recent Activity
              </div>
              {recent.length === 0 ? (
                <p className="text-[12px] text-text-muted">Nothing generated yet.</p>
              ) : recent.map(o => (
                <div key={o.id ?? o.url} className="flex items-center gap-2 text-[12px]">
                  <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    o.type === 'video' ? 'bg-accent-blue' : o.type === 'audio' ? 'bg-amber-400' : 'bg-purple-400'
                  }`} />
                  <span className="truncate flex-1 text-text-secondary">{o.name}</span>
                  <span className="text-[10px] text-text-muted shrink-0">{relativeTime(o.created_at)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* What's new + tagline */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border p-4 bg-bg-secondary flex items-start gap-3">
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
            </div>
            <div className="rounded-2xl border border-border p-4 bg-bg-secondary flex items-center gap-3">
              <Quote size={24} className="text-accent-blue/50 shrink-0" />
              <p className="text-[13px] italic text-text-secondary">
                "Intelligence that never loses sight." <span className="not-italic text-text-muted">— SENTINEL</span>
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
