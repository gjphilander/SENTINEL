import { LayoutDashboard, Settings, X } from 'lucide-react'
import { AppModeToggle, SENTINELBrand } from '../AppModeNavigation'

export function SidebarHeader({
  mobile = false,
  onSettings,
  onClose,
  onDashboard,
}: {
  mobile?: boolean
  onSettings: () => void
  onClose: () => void
  onDashboard?: () => void
}) {
  const size = mobile ? 'sm' : 'md'

  return (
    <header data-testid="sidecar-header" className="shrink-0 border-b border-border px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SENTINELBrand compact={mobile} />
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <AppModeToggle size={size} />
          {onDashboard && (
            <button
              type="button"
              onClick={onDashboard}
              aria-label="Dashboard"
              title="Dashboard"
              className="shrink-0 rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
            >
              <LayoutDashboard size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={mobile ? onClose : onSettings}
            aria-label={mobile ? 'Close sidecar' : 'Settings'}
            title={mobile ? 'Close sidecar' : 'Settings'}
            className="shrink-0 rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
          >
            {mobile ? <X size={16} /> : <Settings size={16} />}
          </button>
        </div>
      </div>
    </header>
  )
}
