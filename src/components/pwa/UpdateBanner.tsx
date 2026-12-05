import { useState } from 'react'
import { RefreshCw, X } from 'lucide-react'
import { applyUpdate, useUpdateReady } from '../../lib/pwa'

export function UpdateBanner() {
  const updateReady = useUpdateReady()
  const [dismissed, setDismissed] = useState(false)

  if (!updateReady || dismissed) return null

  return (
    <div
      className="update-dock pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4"
      style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div
        role="status"
        className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-line bg-surface py-1.5 pr-1.5 pl-3.5 shadow-2xl"
      >
        <RefreshCw className="h-3.5 w-3.5 shrink-0 text-gold" />
        <p className="text-xs text-ink">A new version of ORBIT is ready.</p>
        <button
          type="button"
          onClick={() => void applyUpdate()}
          className="rounded-full bg-gold px-3 py-1 text-[11px] font-medium text-goldink transition-colors hover:bg-gold/90 focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none"
        >
          Reload
        </button>
        <button
          type="button"
          aria-label="Dismiss update notice"
          onClick={() => setDismissed(true)}
          className="rounded-full p-1 text-faint transition-colors hover:bg-elevated hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
