import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '../lib/cn'
import { newId } from '../lib/id'

export type ToastVariant = 'success' | 'error' | 'info'

export interface ToastInput {
  title: string
  description?: string
  variant?: ToastVariant
}

interface ToastItem extends ToastInput {
  id: string
  variant: ToastVariant
}

interface ToastApi {
  push: (toast: ToastInput) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)

const toneStyles: Record<ToastVariant, { icon: string; ring: string }> = {
  success: { icon: 'text-sage', ring: 'border-sage/30' },
  error: { icon: 'text-rose', ring: 'border-rose/35' },
  info: { icon: 'text-gold', ring: 'border-gold/30' },
}

const toneIcons = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: string) => {
    setItems((previous) => previous.filter((item) => item.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const push = useCallback(
    (input: ToastInput) => {
      const item: ToastItem = {
        id: newId(),
        title: input.title,
        description: input.description,
        variant: input.variant ?? 'info',
      }
      setItems((previous) => [...previous.slice(-2), item])
      const timer = setTimeout(() => dismiss(item.id), 4600)
      timers.current.set(item.id, timer)
    },
    [dismiss],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer))
      activeTimers.clear()
    }
  }, [])

  const value = useMemo(() => ({ push, dismiss }), [push, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="toast-stack pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:right-4 sm:left-auto sm:items-end sm:p-6"
      >
        {items.map((item) => {
          const Icon = toneIcons[item.variant]
          const tone = toneStyles[item.variant]
          return (
            <div
              key={item.id}
              role="status"
              className={cn(
                'animate-toast pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-surface p-3.5 shadow-2xl',
                tone.ring,
              )}
            >
              <Icon className={cn('mt-0.5 h-[18px] w-[18px] shrink-0', tone.icon)} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(item.id)}
                className="rounded-md p-1 text-faint transition-colors hover:bg-elevated hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used inside a ToastProvider')
  }
  return context
}
