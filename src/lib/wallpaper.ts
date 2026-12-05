import architecture from '../assets/wallpapers/architecture.jpg'
import mountains from '../assets/wallpapers/mountains.jpg'
import nature from '../assets/wallpapers/nature.jpg'
import space from '../assets/wallpapers/space.jpg'

export type WallpaperMode = 'default' | 'builtin' | 'custom'
export type WallpaperFit = 'cover' | 'contain' | 'stretch' | 'center'

export interface WallpaperSettings {
  mode: WallpaperMode
  builtinId: string | null
  fit: WallpaperFit
  /** Blur radius in px (0–24). */
  blur: number
  /** Image brightness in percent (50–130). */
  brightness: number
  /** Image opacity in percent (0–100). */
  opacity: number
  /** Dark overlay strength in percent (0–90). */
  overlay: number
  /** Subtle gradient scrim layered over the wallpaper. */
  gradient: boolean
}

export interface BuiltinWallpaper {
  id: string
  label: string
  kind: 'image' | 'gradient'
  src?: string
  css?: string
}

export const WALLPAPER_STORAGE_KEY = 'orbit:wallpaper:v1'
export const WALLPAPER_ACCEPT = 'image/jpeg,image/png,image/webp'
export const MAX_WALLPAPER_BYTES = 15 * 1024 * 1024

export const DEFAULT_WALLPAPER: WallpaperSettings = {
  mode: 'default',
  builtinId: null,
  fit: 'cover',
  blur: 0,
  brightness: 92,
  opacity: 100,
  overlay: 36,
  gradient: true,
}

export const WALLPAPERS: BuiltinWallpaper[] = [
  {
    id: 'abstract',
    label: 'Dark abstract gradient',
    kind: 'gradient',
    css:
      'radial-gradient(120% 120% at 18% 0%, #1b2436 0%, #0d121b 48%, #070a10 100%), linear-gradient(135deg, rgba(210, 180, 122, 0.09) 0%, transparent 55%)',
  },
  {
    id: 'midnight',
    label: 'Midnight blue',
    kind: 'gradient',
    css:
      'radial-gradient(130% 130% at 78% 6%, #1b3a66 0%, #0d1c36 44%, #060b16 100%)',
  },
  {
    id: 'black',
    label: 'Minimal black',
    kind: 'gradient',
    css:
      'radial-gradient(120% 120% at 50% 0%, #1c1c1f 0%, #0c0c0e 56%, #050506 100%), linear-gradient(115deg, rgba(255, 255, 255, 0.04) 0%, transparent 50%)',
  },
  { id: 'space', label: 'Deep space', kind: 'image', src: space },
  {
    id: 'architecture',
    label: 'Dark architecture',
    kind: 'image',
    src: architecture,
  },
  { id: 'mountains', label: 'Mountain landscape', kind: 'image', src: mountains },
  { id: 'nature', label: 'Minimal nature', kind: 'image', src: nature },
]

const MODES: WallpaperMode[] = ['default', 'builtin', 'custom']
const FITS: WallpaperFit[] = ['cover', 'contain', 'stretch', 'center']

export function builtinById(id: string | null): BuiltinWallpaper | undefined {
  return id ? WALLPAPERS.find((wallpaper) => wallpaper.id === id) : undefined
}

export function wallpaperLabel(settings: WallpaperSettings): string {
  if (settings.mode === 'custom') return 'Your image'
  if (settings.mode === 'builtin') {
    return builtinById(settings.builtinId)?.label ?? 'Built-in wallpaper'
  }
  return 'ORBIT default'
}

export interface WallpaperSource {
  imageUrl: string | null
  gradientCss: string | null
  label: string
  kind: 'image' | 'gradient' | 'default'
}

export function wallpaperSource(
  settings: WallpaperSettings,
  customUrl: string | null,
): WallpaperSource {
  if (settings.mode === 'custom') {
    if (customUrl) {
      return {
        imageUrl: customUrl,
        gradientCss: null,
        label: 'Your image',
        kind: 'image',
      }
    }
    return {
      imageUrl: null,
      gradientCss: null,
      label: 'Your image',
      kind: 'default',
    }
  }

  if (settings.mode === 'builtin') {
    const wallpaper = builtinById(settings.builtinId)
    if (wallpaper?.kind === 'image' && wallpaper.src) {
      return {
        imageUrl: wallpaper.src,
        gradientCss: null,
        label: wallpaper.label,
        kind: 'image',
      }
    }
    if (wallpaper?.kind === 'gradient' && wallpaper.css) {
      return {
        imageUrl: null,
        gradientCss: wallpaper.css,
        label: wallpaper.label,
        kind: 'gradient',
      }
    }
  }

  return {
    imageUrl: null,
    gradientCss: null,
    label: 'ORBIT default',
    kind: 'default',
  }
}

function clampNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

export function sanitizeWallpaperSettings(value: unknown): WallpaperSettings {
  const record = (value && typeof value === 'object' ? value : {}) as Record<
    string,
    unknown
  >

  let mode = MODES.includes(record.mode as WallpaperMode)
    ? (record.mode as WallpaperMode)
    : DEFAULT_WALLPAPER.mode
  let builtinId =
    typeof record.builtinId === 'string' ? record.builtinId : null

  if (mode === 'builtin' && !builtinById(builtinId)) {
    mode = 'default'
    builtinId = null
  }
  if (mode !== 'builtin') builtinId = null

  return {
    mode,
    builtinId,
    fit: FITS.includes(record.fit as WallpaperFit)
      ? (record.fit as WallpaperFit)
      : DEFAULT_WALLPAPER.fit,
    blur: clampNumber(record.blur, DEFAULT_WALLPAPER.blur, 0, 24),
    brightness: clampNumber(
      record.brightness,
      DEFAULT_WALLPAPER.brightness,
      50,
      130,
    ),
    opacity: clampNumber(record.opacity, DEFAULT_WALLPAPER.opacity, 0, 100),
    overlay: clampNumber(record.overlay, DEFAULT_WALLPAPER.overlay, 0, 90),
    gradient:
      typeof record.gradient === 'boolean'
        ? record.gradient
        : DEFAULT_WALLPAPER.gradient,
  }
}

export function loadWallpaperSettings(): WallpaperSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_WALLPAPER }
  try {
    const raw = window.localStorage.getItem(WALLPAPER_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_WALLPAPER }
    return sanitizeWallpaperSettings(JSON.parse(raw) as unknown)
  } catch {
    return { ...DEFAULT_WALLPAPER }
  }
}

export function saveWallpaperSettings(settings: WallpaperSettings): boolean {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(
      WALLPAPER_STORAGE_KEY,
      JSON.stringify(settings),
    )
    return true
  } catch {
    return false
  }
}

const IMAGE_EXTENSION = /\.(jpe?g|png|webp)$/i
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export function validateWallpaperFile(file: File): string | null {
  const type = file.type.toLowerCase()
  const allowed = ALLOWED_TYPES.has(type) || IMAGE_EXTENSION.test(file.name)
  if (!allowed) {
    return 'Choose a JPG, PNG or WEBP image.'
  }
  if (file.size === 0) {
    return 'That file is empty. Choose another image.'
  }
  if (file.size > MAX_WALLPAPER_BYTES) {
    return 'That image is larger than 15 MB. Choose a smaller file.'
  }
  return null
}

const DB_NAME = 'orbit-wallpaper'
const DB_VERSION = 1
const STORE_NAME = 'images'
const CUSTOM_KEY = 'custom'

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(
      new Error('This browser does not support storing images locally.'),
    )
  }
  if (dbPromise) return dbPromise

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => {
      dbPromise = null
      reject(request.error ?? new Error('Could not open image storage.'))
    }
    request.onblocked = () => {
      dbPromise = null
      reject(new Error('Image storage is blocked by another tab.'))
    }
  })

  return dbPromise
}

export async function readCustomWallpaper(): Promise<Blob | null> {
  const db = await openDb()
  return new Promise<Blob | null>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly')
    const request = transaction.objectStore(STORE_NAME).get(CUSTOM_KEY)
    request.onsuccess = () => {
      resolve(request.result instanceof Blob ? request.result : null)
    }
    request.onerror = () => {
      reject(request.error ?? new Error('Could not read the saved image.'))
    }
  })
}

export async function writeCustomWallpaper(blob: Blob): Promise<void> {
  const db = await openDb()
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put(blob, CUSTOM_KEY)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => {
      reject(transaction.error ?? new Error('Could not save the image.'))
    }
    transaction.onabort = () => {
      reject(transaction.error ?? new Error('Could not save the image.'))
    }
  })
}

export async function deleteCustomWallpaper(): Promise<void> {
  const db = await openDb()
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).delete(CUSTOM_KEY)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => {
      reject(transaction.error ?? new Error('Could not remove the image.'))
    }
    transaction.onabort = () => {
      reject(transaction.error ?? new Error('Could not remove the image.'))
    }
  })
}
