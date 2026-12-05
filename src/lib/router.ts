import { useEffect, useState } from 'react'
import { SECTIONS } from './defaults'
import type { Section } from './types'

function readHash(): Section {
  if (typeof window === 'undefined') return 'overview'
  const raw = window.location.hash.replace(/^#\/?/, '').trim()
  return SECTIONS.find((section) => section === raw) ?? 'overview'
}

export function navigate(section: Section): void {
  if (typeof window === 'undefined') return
  const next = `#/${section}`
  if (window.location.hash === next) return
  window.location.hash = next
}

export function useRoute(): Section {
  const [section, setSection] = useState<Section>(readHash)

  useEffect(() => {
    const onChange = () => setSection(readHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [section])

  return section
}
