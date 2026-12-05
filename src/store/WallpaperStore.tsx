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
import {
  deleteCustomWallpaper,
  loadWallpaperSettings,
  readCustomWallpaper,
  sanitizeWallpaperSettings,
  saveWallpaperSettings,
  wallpaperSource,
  writeCustomWallpaper,
} from '../lib/wallpaper'
import type { WallpaperSettings } from '../lib/wallpaper'

interface WallpaperValue {
  settings: WallpaperSettings
  customUrl: string | null
  hasCustom: boolean
  applyWallpaper: (next: WallpaperSettings, file?: File) => Promise<void>
  removeWallpaper: () => Promise<void>
}

const WallpaperContext = createContext<WallpaperValue | null>(null)

export function WallpaperProvider({ children }: { children: ReactNode }) {
  const { push } = useToast()
  const [settings, setSettings] = useState<WallpaperSettings>(() =>
    loadWallpaperSettings(),
  )
  const [customUrl, setCustomUrlState] = useState<string | null>(null)
  const urlRef = useRef<string | null>(null)

  const setCustomUrl = useCallback((url: string | null) => {
    if (urlRef.current && urlRef.current !== url) {
      URL.revokeObjectURL(urlRef.current)
    }
    urlRef.current = url
    setCustomUrlState(url)
  }, [])

  useEffect(() => {
    let active = true
    readCustomWallpaper()
      .then((blob) => {
        if (!active) return
        if (!blob) {
          // The stored settings pointed at an upload that is gone (storage was
          // cleared) — fall back to the default background instead of a blank one.
          setSettings((current) => {
            if (current.mode !== 'custom') return current
            const next: WallpaperSettings = {
              ...current,
              mode: 'default',
              builtinId: null,
            }
            saveWallpaperSettings(next)
            return next
          })
          return
        }
        if (urlRef.current) return
        setCustomUrl(URL.createObjectURL(blob))
      })
      .catch(() => {
        // Uploaded images are optional — the default background still works.
      })
    return () => {
      active = false
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current)
        urlRef.current = null
      }
    }
  }, [setCustomUrl])

  useEffect(() => {
    const source = wallpaperSource(settings, customUrl)
    if (source.kind === 'default') {
      delete document.documentElement.dataset.wallpaper
    } else {
      document.documentElement.dataset.wallpaper = 'on'
    }
  }, [settings, customUrl])

  const applyWallpaper = useCallback(
    async (next: WallpaperSettings, file?: File) => {
      let safe = sanitizeWallpaperSettings(next)

      if (file) {
        safe = { ...safe, mode: 'custom', builtinId: null }
        try {
          await writeCustomWallpaper(file)
        } catch {
          push({
            title: 'Image kept for this session',
            description:
              'ORBIT could not save the image on this device, so it may not survive a refresh.',
            variant: 'error',
          })
        }
        setCustomUrl(URL.createObjectURL(file))
      } else if (safe.mode === 'custom' && !urlRef.current) {
        safe = { ...safe, mode: 'default', builtinId: null }
      }

      setSettings(safe)
      if (!saveWallpaperSettings(safe)) {
        push({
          title: 'Wallpaper not saved',
          description:
            'Its settings could not be stored in this browser, so they may reset on refresh.',
          variant: 'error',
        })
      }
    },
    [push, setCustomUrl],
  )

  const removeWallpaper = useCallback(async () => {
    try {
      await deleteCustomWallpaper()
    } catch {
      // Even if storage refuses, the default background is restored below.
    }
    setCustomUrl(null)
    const next: WallpaperSettings = {
      ...settings,
      mode: 'default',
      builtinId: null,
    }
    setSettings(next)
    saveWallpaperSettings(next)
    push({
      title: 'Default background restored',
      description: 'Your wallpaper was removed from this device.',
      variant: 'info',
    })
  }, [settings, push, setCustomUrl])

  const value = useMemo(
    () => ({
      settings,
      customUrl,
      hasCustom: Boolean(customUrl),
      applyWallpaper,
      removeWallpaper,
    }),
    [settings, customUrl, applyWallpaper, removeWallpaper],
  )

  return (
    <WallpaperContext.Provider value={value}>
      {children}
    </WallpaperContext.Provider>
  )
}

export function useWallpaper(): WallpaperValue {
  const context = useContext(WallpaperContext)
  if (!context) {
    throw new Error('useWallpaper must be used inside a WallpaperProvider')
  }
  return context
}
