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
import { useToast } from '../components/Toast'
import { createSeedData } from '../lib/seed'
import { loadData, saveData } from '../lib/storage'
import type { AppData, ResolvedTheme } from '../lib/types'

interface StoreValue {
  data: AppData | null
  theme: ResolvedTheme
  mutate: (updater: (current: AppData) => AppData) => void
  replaceAll: (next: AppData) => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const { push } = useToast()
  const [data, setData] = useState<AppData | null>(null)
  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window === 'undefined') return true
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const saveErrorShown = useRef(false)

  useEffect(() => {
    const result = loadData()
    if (result.error) {
      push({
        title: 'Storage notice',
        description: result.error,
        variant: 'error',
      })
    }
    const initial = result.data ?? createSeedData()
    const timer = window.setTimeout(() => setData(initial), 320)
    return () => window.clearTimeout(timer)
  }, [push])

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const preference = data?.preferences.theme ?? 'dark'
  const theme: ResolvedTheme =
    preference === 'system' ? (systemDark ? 'dark' : 'light') : preference

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#090d13' : '#f4f2ec')
    }
  }, [theme])

  useEffect(() => {
    if (!data) return
    const result = saveData(data)
    if (!result.ok && result.error && !saveErrorShown.current) {
      saveErrorShown.current = true
      push({
        title: 'Changes are not being saved',
        description: result.error,
        variant: 'error',
      })
    }
  }, [data, push])

  const mutate = useCallback((updater: (current: AppData) => AppData) => {
    setData((current) => (current ? updater(current) : current))
  }, [])

  const replaceAll = useCallback((next: AppData) => {
    saveErrorShown.current = false
    setData(next)
  }, [])

  const value = useMemo(
    () => ({ data, theme, mutate, replaceAll }),
    [data, theme, mutate, replaceAll],
  )

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  )
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext)
  if (!context) {
    throw new Error('useStore must be used inside an AppStoreProvider')
  }
  return context
}

export function useData(): AppData {
  const { data } = useStore()
  if (!data) {
    throw new Error('ORBIT data is still loading')
  }
  return data
}
