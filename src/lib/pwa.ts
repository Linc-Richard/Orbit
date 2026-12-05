import { useEffect, useState, useSyncExternalStore } from 'react'

/* ---------------------------------------------------------------- types ---- */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export type InstallPlatform = 'android' | 'ios' | 'desktop'

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable'

export interface InstallState {
  /** Chrome fired `beforeinstallprompt` and the install prompt can be shown. */
  canInstall: boolean
  /** ORBIT is already running as an installed app. */
  installed: boolean
  platform: InstallPlatform
  /** Installation requires HTTPS (or localhost). */
  secure: boolean
}

/* --------------------------------------------------------------- helpers ---- */

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function detectPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'desktop'
  const ua = navigator.userAgent
  if (
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  ) {
    return 'ios'
  }
  if (/android|samsungbrowser/i.test(ua)) return 'android'
  return 'desktop'
}

export function installInstructions(platform: InstallPlatform): string {
  if (platform === 'ios') {
    return 'Open the Share menu in Safari and choose “Add to Home Screen”.'
  }
  if (platform === 'android') {
    return 'Open the browser menu and choose “Install app”, or “Add page to → Home screen” in Samsung Internet.'
  }
  return 'Use the install icon in the browser address bar, or open Chrome’s menu and choose “Install ORBIT”.'
}

/* --------------------------------------------------------- install prompt ---- */

let deferredPrompt: BeforeInstallPromptEvent | null = null
let installed = isStandalone()
const installListeners = new Set<() => void>()

function readInstallState(): InstallState {
  return {
    canInstall: Boolean(deferredPrompt) && !installed,
    installed,
    platform: detectPlatform(),
    secure: typeof window !== 'undefined' ? window.isSecureContext : false,
  }
}

let installSnapshot: InstallState = readInstallState()

function notifyInstall() {
  installSnapshot = readInstallState()
  installListeners.forEach((listener) => listener())
}

function subscribeInstall(listener: () => void) {
  installListeners.add(listener)
  return () => installListeners.delete(listener)
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    notifyInstall()
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    installed = true
    notifyInstall()
  })

  const displayMode = window.matchMedia('(display-mode: standalone)')
  displayMode.addEventListener?.('change', () => {
    installed = isStandalone()
    notifyInstall()
  })
}

export function useInstallPrompt(): InstallState & {
  install: () => Promise<InstallOutcome>
} {
  const state = useSyncExternalStore(
    subscribeInstall,
    () => installSnapshot,
    () => installSnapshot,
  )

  return {
    ...state,
    install: async () => {
      const event = deferredPrompt
      if (!event || installed) return 'unavailable'
      try {
        await event.prompt()
        const choice = await event.userChoice
        if (choice.outcome === 'accepted') {
          deferredPrompt = null
          notifyInstall()
        }
        return choice.outcome
      } catch {
        return 'unavailable'
      }
    },
  }
}

/* ----------------------------------------------------- service worker/app ---- */

let updateReady = false
let updateCheckStarted = false
let updateRegistration: ServiceWorkerRegistration | null = null
let reloadPending = false
const updateListeners = new Set<() => void>()

function setUpdateReady(next: boolean) {
  if (updateReady === next) return
  updateReady = next
  updateListeners.forEach((listener) => listener())
}

function subscribeUpdate(listener: () => void) {
  updateListeners.add(listener)
  return () => updateListeners.delete(listener)
}

function trackWorker(worker: ServiceWorker | null) {
  if (!worker) return
  worker.addEventListener('statechange', () => {
    if (worker.state === 'installed' && navigator.serviceWorker.controller) {
      setUpdateReady(true)
    }
  })
}

function watchRegistration(registration: ServiceWorkerRegistration) {
  updateRegistration = registration
  if (registration.waiting && navigator.serviceWorker.controller) {
    setUpdateReady(true)
  }
  trackWorker(registration.installing)
  registration.addEventListener('updatefound', () => {
    trackWorker(registration.installing)
  })
}

/** Registers the offline service worker and watches for new versions. */
export function registerPwa(): void {
  if (updateCheckStarted || typeof window === 'undefined') return
  updateCheckStarted = true
  if (!import.meta.env.PROD) return
  if (!('serviceWorker' in navigator)) return

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadPending) {
      reloadPending = false
      window.location.reload()
    }
  })

  const register = () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        watchRegistration(registration)
        const check = () => {
          void registration.update().catch(() => {
            // Updates are best-effort; the app keeps working offline.
          })
        }
        window.setInterval(check, 60 * 60 * 1000)
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') check()
        })
      })
      .catch(() => {
        // No service worker (private mode, blocked storage) — the app still runs.
      })
  }

  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}

export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    subscribeUpdate,
    () => updateReady,
    () => false,
  )
}

/** Activates a newly installed version and reloads into it. */
export async function applyUpdate(): Promise<void> {
  reloadPending = true
  const waiting = updateRegistration?.waiting
  if (!waiting) {
    window.location.reload()
    return
  }
  waiting.postMessage({ type: 'SKIP_WAITING' })
  // Fallback if the worker never takes control (e.g. an older browser).
  window.setTimeout(() => {
    if (reloadPending) {
      reloadPending = false
      window.location.reload()
    }
  }, 2500)
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )

  useEffect(() => {
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    setOnline(navigator.onLine)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  return online
}

let offlineReady =
  typeof navigator !== 'undefined' &&
  'serviceWorker' in navigator &&
  Boolean(navigator.serviceWorker.controller)
const offlineReadyListeners = new Set<() => void>()

function refreshOfflineReady() {
  const next = Boolean(navigator.serviceWorker.controller)
  if (next === offlineReady) return
  offlineReady = next
  offlineReadyListeners.forEach((listener) => listener())
}

function subscribeOfflineReady(listener: () => void) {
  offlineReadyListeners.add(listener)
  return () => offlineReadyListeners.delete(listener)
}

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener(
    'controllerchange',
    refreshOfflineReady,
  )
  navigator.serviceWorker.ready.then(refreshOfflineReady).catch(() => {})
}

/** True once the app shell is cached and can open without a connection. */
export function useOfflineReady(): boolean {
  return useSyncExternalStore(
    subscribeOfflineReady,
    () => offlineReady,
    () => false,
  )
}
