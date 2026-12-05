import { useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../../lib/motion'

interface CountUpProps {
  value: number
  format?: (value: number) => string
  className?: string
}

const defaultFormat = (number: number) => String(Math.round(number))

/**
 * Eased number roll used for scores and money. It only animates when the
 * value actually changes, and renders the exact number immediately when
 * reduced motion is requested.
 */
export function CountUp(props: CountUpProps) {
  const reduced = usePrefersReducedMotion()
  if (reduced) {
    const format = props.format ?? defaultFormat
    return <span className={props.className}>{format(props.value)}</span>
  }
  return <AnimatedCount {...props} />
}

function AnimatedCount({ value, format = defaultFormat, className }: CountUpProps) {
  const [display, setDisplay] = useState(0)
  const current = useRef(0)
  const frame = useRef(0)

  useEffect(() => {
    const from = current.current
    if (from === value) return

    // Browsers freeze rAF in hidden tabs, and an installed app can be opened
    // in the background. Never leave a real number sitting at zero: if the
    // tab is not visible, or the frame loop does not run, show the result.
    const finish = () => {
      current.current = value
      setDisplay(value)
    }
    const fallback = window.setTimeout(
      finish,
      document.visibilityState === 'hidden' ? 0 : 810,
    )

    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 720)
      const eased = 1 - Math.pow(1 - progress, 3)
      const next = from + (value - from) * eased
      current.current = next
      setDisplay(next)
      if (progress < 1) {
        frame.current = requestAnimationFrame(tick)
      } else {
        current.current = value
        setDisplay(value)
      }
    }

    frame.current = requestAnimationFrame(tick)
    return () => {
      window.clearTimeout(fallback)
      cancelAnimationFrame(frame.current)
    }
  }, [value])

  return <span className={className}>{format(display)}</span>
}
