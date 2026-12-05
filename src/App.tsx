import { Suspense, lazy } from 'react'
import type { ComponentType } from 'react'
import { AppShell, BootScreen } from './components/Layout'
import { OrbitLogo } from './components/brand/OrbitLogo'
import { ToastProvider } from './components/Toast'
import { useRoute } from './lib/router'
import type { Section } from './lib/types'
import { AppStoreProvider, useStore } from './store/AppStore'
import { WallpaperProvider } from './store/WallpaperStore'
import { OverviewPage } from './pages/Overview'
import { MyDayPage } from './pages/MyDay'
import { HabitsPage } from './pages/Habits'
import { GoalsPage } from './pages/Goals'
import { SettingsPage } from './pages/Settings'

// Money and Progress carry the charting library. Splitting them keeps the
// first paint light; both pages still work offline once visited, because the
// service worker precaches every built chunk.
const MoneyPage = lazy(() =>
  import('./pages/Money').then((module) => ({ default: module.MoneyPage })),
)
const ProgressPage = lazy(() =>
  import('./pages/Progress').then((module) => ({
    default: module.ProgressPage,
  })),
)

const PAGES: Record<Section, ComponentType> = {
  overview: OverviewPage,
  day: MyDayPage,
  habits: HabitsPage,
  goals: GoalsPage,
  money: MoneyPage,
  progress: ProgressPage,
  settings: SettingsPage,
}

function PageLoading() {
  return (
    <div
      className="flex items-center justify-center gap-3 py-24"
      role="status"
      aria-label="Loading page"
    >
      <OrbitLogo size={26} />
      <span className="text-xs text-muted">Loading…</span>
    </div>
  )
}

function Workspace() {
  const route = useRoute()
  const Page = PAGES[route]

  return (
    <AppShell current={route}>
      <div key={route} className="page-enter">
        <Suspense fallback={<PageLoading />}>
          <Page />
        </Suspense>
      </div>
    </AppShell>
  )
}

function WorkspaceGate() {
  const { data } = useStore()
  if (!data) return <BootScreen />
  return <Workspace />
}

function App() {
  return (
    <ToastProvider>
      <WallpaperProvider>
        <AppStoreProvider>
          <WorkspaceGate />
        </AppStoreProvider>
      </WallpaperProvider>
    </ToastProvider>
  )
}

export default App
