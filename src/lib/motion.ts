import { useEffect, useRef, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

/**
 * Single source of truth for motion preferences. CSS already honours
 * `prefers-reduced-motion` globally; this hook lets JS-driven motion
 * (counters, celebrations, charts) follow the same rule.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia(QUERY).matches
  })

  useEffect(() => {
    const query = window.matchMedia(QUERY)
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  return reduced
}

/**
 * Shows a short celebration when `active` flips from false to true.
 * Nothing is celebrated on first render, so reopening a page a user has
 * already finished does not burst again.
 */
export function useCelebration(active: boolean): boolean {
  const [show, setShow] = useState(false)
  const previous = useRef(active)

  useEffect(() => {
    const was = previous.current
    previous.current = active
    if (!active || was) return
    setShow(true)
    const timer = window.setTimeout(() => setShow(false), 5200)
    return () => window.clearTimeout(timer)
  }, [active])

  return show
}
