import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ChevronsLeft,
  ChevronsRight,
  Download,
  LayoutDashboard,
  ListChecks,
  Menu,
  Repeat2,
  Settings2,
  Target,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../lib/cn'
import { navigate } from '../lib/router'
import type { Section } from '../lib/types'
import { useData } from '../store/AppStore'
import { useInstallPrompt, useOnlineStatus } from '../lib/pwa'
import { OrbitLogo } from './brand/OrbitLogo'
import { UpdateBanner } from './pwa/UpdateBanner'
import { WallpaperRenderer } from './wallpaper/WallpaperRenderer'

const NAV_GROUPS: {
  label: string
  items: { section: Section; icon: LucideIcon }[]
}[] = [
  {
    label: 'Daily',
    items: [
      { section: 'overview', icon: LayoutDashboard },
      { section: 'day', icon: ListChecks },
      { section: 'habits', icon: Repeat2 },
      { section: 'goals', icon: Target },
      { section: 'money', icon: Wallet },
    ],
  },
  {
    label: 'Review',
    items: [
      { section: 'progress', icon: TrendingUp },
      { section: 'settings', icon: Settings2 },
    ],
  },
]

const LABELS: Record<Section, string> = {
  overview: 'Overview',
  day: 'My Day',
  habits: 'Habits',
  goals: 'Goals',
  money: 'Money',
  progress: 'Progress',
  settings: 'Settings',
}

const TAB_ITEMS: { section: Section; icon: LucideIcon }[] = [
  { section: 'overview', icon: LayoutDashboard },
  { section: 'day', icon: ListChecks },
  { section: 'habits', icon: Repeat2 },
  { section: 'goals', icon: Target },
  { section: 'money', icon: Wallet },
]

const SIDEBAR_KEY = 'orbit:sidebar:collapsed'

function readCollapsedSidebar(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === '1'
  } catch {
    return false
  }
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2)
  const value = parts.map((part) => part[0]?.toUpperCase() ?? '').join('')
  return value || 'O'
}

function NavList({
  current,
  onNavigate,
  collapsed,
}: {
  current: Section
  onNavigate: (section: Section) => void
  collapsed: boolean
}) {
  return (
    <nav
      aria-label="Main navigation"
      className={collapsed ? 'space-y-4' : 'space-y-6'}
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {collapsed ? (
            <div className="mx-auto mb-2 h-px w-6 bg-line" />
          ) : (
            <p className="mb-2 px-3 text-[10px] font-medium tracking-[0.2em] text-faint uppercase">
              {group.label}
            </p>
          )}
          <div className="space-y-1">
            {group.items.map(({ section, icon: Icon }) => {
              const active = section === current
              return (
                <button
                  key={section}
                  type="button"
                  aria-label={LABELS[section]}
                  aria-current={active ? 'page' : undefined}
                  title={collapsed ? LABELS[section] : undefined}
                  data-active={active}
                  data-icon={section}
                  onClick={() => onNavigate(section)}
                  className={cn(
                    'nav-link group flex w-full items-center gap-3 rounded-xl py-2.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none',
                    collapsed ? 'justify-center px-0' : 'px-3',
                    active
                      ? 'bg-goldsoft text-gold'
                      : 'text-muted hover:bg-elevated hover:text-ink',
                  )}
                >
                  <span className="nav-icon">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
                  </span>
                  {collapsed ? null : (
                    <span className="font-medium">{LABELS[section]}</span>
                  )}
                  {active && !collapsed ? (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold" />
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}

function ProfileCard({ collapsed = false }: { collapsed?: boolean }) {
  const data = useData()
  const name = data.preferences.name

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => navigate('settings')}
        aria-label={`Open settings for ${name}`}
        title={name}
        className="mx-auto flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 bg-goldsoft text-[11px] font-semibold text-gold transition-colors hover:border-gold/60 focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none"
      >
        {initials(name)}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={() => navigate('settings')}
      aria-label={`Open settings for ${name}`}
      className="block w-full rounded-xl border border-line bg-elevated p-3 text-left transition-colors hover:border-strong focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-goldsoft text-[11px] font-semibold text-gold">
          {initials(name)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{name}</p>
          <p className="truncate text-[11px] text-muted">
            {data.preferences.focus || 'Personal operating system'}
          </p>
        </div>
      </div>
    </button>
  )
}

function ConnectionLine() {
  const online = useOnlineStatus()
  return (
    <p className="flex items-center gap-1.5 px-1 text-[10px] text-faint">
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          online ? 'bg-sage' : 'bg-rose',
        )}
      />
      {online
        ? 'Offline-first · saved on this device'
        : 'Offline · changes saved on this device'}
    </p>
  )
}

function SidebarContent({
  current,
  onNavigate,
  collapsed = false,
  onToggleCollapse,
}: {
  current: Section
  onNavigate: (section: Section) => void
  collapsed?: boolean
  onToggleCollapse?: () => void
}) {
  return (
    <div className="flex h-full w-full min-w-0 flex-col">
      <button
        type="button"
        onClick={() => onNavigate('overview')}
        className={cn(
          'flex items-center rounded-xl text-left focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none',
          collapsed ? 'justify-center' : 'gap-3 px-1',
        )}
        aria-label="Go to overview"
      >
        <OrbitLogo size={collapsed ? 30 : 36} />
        {collapsed ? null : (
          <span>
            <span className="type-display block text-sm tracking-[0.3em] text-ink">
              ORBIT
            </span>
            <span className="block text-[10px] tracking-[0.16em] text-faint uppercase">
              Personal OS
            </span>
          </span>
        )}
      </button>

      <div className={cn('flex-1 overflow-y-auto', collapsed ? 'mt-5' : 'mt-8')}>
        <NavList
          current={current}
          onNavigate={onNavigate}
          collapsed={collapsed}
        />
      </div>

      <div className={cn('space-y-3', collapsed ? 'mt-4' : 'mt-6')}>
        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : undefined}
            className={cn(
              'nav-link flex w-full items-center rounded-xl py-2 text-muted transition-colors hover:bg-elevated hover:text-ink focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none',
              collapsed ? 'justify-center px-0' : 'gap-3 px-3',
            )}
          >
            <span className="nav-icon">
              {collapsed ? (
                <ChevronsRight className="h-4 w-4" />
              ) : (
                <ChevronsLeft className="h-4 w-4" />
              )}
            </span>
            {collapsed ? null : (
              <span className="text-xs font-medium">Collapse</span>
            )}
          </button>
        ) : null}
        <ProfileCard collapsed={collapsed} />
        {collapsed ? null : <ConnectionLine />}
      </div>
    </div>
  )
}

function MobileTabBar({ current }: { current: Section }) {
  return (
    <nav aria-label="Primary" className="mobile-tabbar lg:hidden">
      {TAB_ITEMS.map(({ section, icon: Icon }) => {
        const active = section === current
        return (
          <button
            key={section}
            type="button"
            aria-current={active ? 'page' : undefined}
            aria-label={LABELS[section]}
            data-icon={section}
            onClick={() => navigate(section)}
            className={cn('mobile-tab', active && 'is-active')}
          >
            <span className="mobile-tab-icon">
              <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />
            </span>
            <span className="text-[10px] font-medium tracking-wide">
              {LABELS[section]}
            </span>
          </button>
        )
      })}
    </nav>
  )
}

export function AppShell({
  current,
  children,
}: {
  current: Section
  children: ReactNode
}) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(readCollapsedSidebar)
  const { canInstall, installed, install } = useInstallPrompt()
  const online = useOnlineStatus()

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0')
      } catch {
        // A blocked localStorage should never break navigation.
      }
      return next
    })
  }

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previous
    }
  }, [drawerOpen])

  const go = (section: Section) => {
    navigate(section)
    setDrawerOpen(false)
  }

  return (
    <div className="relative flex min-h-svh bg-bg">
      <WallpaperRenderer />
      <div aria-hidden="true" className="app-ambient" />

      <aside
        className={cn(
          'sticky top-0 z-10 hidden h-svh shrink-0 border-r border-line bg-surface/60 px-3 py-6 backdrop-blur-xl transition-[width] duration-300 ease-out lg:flex',
          collapsed ? 'w-[76px]' : 'w-64 xl:w-72',
        )}
      >
        <SidebarContent
          current={current}
          onNavigate={go}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
        />
      </aside>

      <div className="relative z-10 min-w-0 flex-1">
        <header
          className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 pt-3 pb-3 backdrop-blur-sm lg:hidden"
          style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top, 0px))' }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <OrbitLogo size={30} />
            <div className="min-w-0">
              <p className="type-display text-xs tracking-[0.28em] text-ink">
                ORBIT
              </p>
              <p className="truncate text-[10px] text-faint">
                {LABELS[current]}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!online ? (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-rose/30 bg-rose/10 px-2 py-1 text-[10px] font-medium text-rose"
                title="Offline — changes are saved on this device"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-rose" />
                Offline
              </span>
            ) : null}
            {canInstall && !installed ? (
              <button
                type="button"
                aria-label="Install ORBIT"
                onClick={() => void install()}
                className="btn-motion inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-gold hover:border-strong focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none"
              >
                <Download className="h-4 w-4" />
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Open navigation"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
              className="btn-motion inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
          </div>
        </header>

        <main className="app-main mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">
          {children}
        </main>
      </div>

      <MobileTabBar current={current} />

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="animate-fade absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            className="animate-rise absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-line bg-surface px-4 py-6"
            style={{
              paddingTop: 'calc(1.5rem + env(safe-area-inset-top, 0px))',
              paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
            }}
          >
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg border border-line p-1.5 text-muted transition-colors hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarContent current={current} onNavigate={go} />
          </div>
        </div>
      ) : null}

      <UpdateBanner />
    </div>
  )
}

export function BootScreen() {
  return (
    <div
      className="animate-fade flex min-h-svh flex-col items-center justify-center gap-6 bg-bg px-6"
      role="status"
      aria-live="polite"
    >
      <OrbitLogo size={66} />
      <div className="text-center">
        <p className="type-display text-sm tracking-[0.4em] text-ink uppercase">
          Orbit
        </p>
        <p className="mt-2 text-xs text-muted">Opening your workspace…</p>
      </div>
    </div>
  )
}
