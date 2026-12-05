import { useState } from 'react'
import type { CSSProperties } from 'react'
import { Check, X } from 'lucide-react'
import { cn } from '../../lib/cn'

const DOT_COLORS = [
  'var(--app-gold)',
  'var(--app-sage)',
  'var(--app-blue)',
  'var(--app-violet)',
]

const DOTS = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2
  const distance = 46 + (index % 4) * 18
  return {
    id: index,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance - 22,
    delay: (index % 5) * 60,
    color: DOT_COLORS[index % DOT_COLORS.length],
  }
})

/**
 * A quiet, finished-feeling reward: one burst of colour, then a clear
 * message. Motion is CSS-only, so reduced-motion users just see the
 * message and the tick.
 */
export function Celebration({
  title,
  detail,
  className,
}: {
  title: string
  detail: string
  className?: string
}) {
  const [closed, setClosed] = useState(false)
  if (closed) return null

  return (
    <div
      role="status"
      className={cn('celebrate animate-fade', className)}
    >
      <div className="celebrate-burst" aria-hidden="true">
        {DOTS.map((dot) => (
          <span
            key={dot.id}
            className="celebrate-dot"
            style={
              {
                background: dot.color,
                animationDelay: `${dot.delay}ms`,
                '--tx': `${dot.x}px`,
                '--ty': `${dot.y}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <span className="celebrate-check" aria-hidden="true">
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{detail}</p>
      </div>
      <button
        type="button"
        aria-label="Dismiss celebration"
        onClick={() => setClosed(true)}
        className="rounded-md p-1 text-faint transition-colors hover:bg-elevated hover:text-ink"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
