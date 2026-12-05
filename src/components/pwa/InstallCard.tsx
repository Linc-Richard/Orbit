import { useState } from 'react'
import {
  CheckCircle2,
  Download,
  RefreshCw,
  Smartphone,
  WifiOff,
} from 'lucide-react'
import { Badge, Button, Card, CardHeader } from '../ui'
import { useToast } from '../Toast'
import {
  applyUpdate,
  installInstructions,
  useInstallPrompt,
  useOfflineReady,
  useOnlineStatus,
  useUpdateReady,
} from '../../lib/pwa'

export function InstallCard() {
  const { canInstall, installed, platform, secure, install } =
    useInstallPrompt()
  const offlineReady = useOfflineReady()
  const updateReady = useUpdateReady()
  const online = useOnlineStatus()
  const { push } = useToast()
  const [busy, setBusy] = useState(false)

  const handleInstall = async () => {
    setBusy(true)
    const outcome = await install()
    setBusy(false)
    if (outcome === 'accepted') {
      push({
        title: 'ORBIT installed',
        description: 'Open it from your home screen or app list.',
        variant: 'success',
      })
    } else if (outcome === 'unavailable') {
      push({
        title: 'Install from the browser menu',
        description: installInstructions(platform),
        variant: 'info',
      })
    }
  }

  return (
    <Card className="p-5">
      <CardHeader
        title="Install ORBIT"
        subtitle="Run it full-screen, like a native app"
        action={
          <Badge tone={installed ? 'sage' : 'gold'}>
            {installed ? 'Installed' : 'Web app'}
          </Badge>
        }
      />

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
        <img
          src="/icons/icon-192.png"
          alt=""
          width={64}
          height={64}
          className="h-16 w-16 shrink-0 rounded-2xl border border-line"
        />

        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-xs leading-relaxed text-muted">
            {installed
              ? 'ORBIT is running as an installed app. It opens in its own window, keeps everything on this device and stays available without a connection.'
              : 'Add ORBIT to your home screen or desktop. It opens without browser chrome, keeps all your local data and still works without a connection.'}
          </p>

          <ul className="grid gap-1.5 text-[11px] text-muted sm:grid-cols-2">
            <li className="flex items-center gap-1.5">
              <WifiOff className="h-3.5 w-3.5 shrink-0 text-gold" />
              {offlineReady
                ? 'Cached and ready offline'
                : 'Offline cache is prepared on the first visit'}
            </li>
            <li className="flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 shrink-0 text-gold" />
              {platform === 'android'
                ? 'Ready for Android & Samsung'
                : platform === 'ios'
                  ? 'Add to the iOS home screen'
                  : 'Opens in a desktop app window'}
            </li>
          </ul>

          <div className="flex flex-wrap items-center gap-2">
            {installed ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-sage">
                <CheckCircle2 className="h-4 w-4" />
                Installed on this device
              </span>
            ) : canInstall ? (
              <Button
                variant="primary"
                disabled={busy}
                onClick={() => void handleInstall()}
              >
                <Download className="h-4 w-4" />
                {busy ? 'Opening installer…' : 'Install ORBIT'}
              </Button>
            ) : (
              <p className="text-[11px] leading-relaxed text-faint">
                {secure
                  ? installInstructions(platform)
                  : 'Installation needs ORBIT to be served over HTTPS.'}
              </p>
            )}

            {updateReady ? (
              <Button variant="secondary" onClick={() => void applyUpdate()}>
                <RefreshCw className="h-4 w-4" />
                Reload to update
              </Button>
            ) : null}
          </div>

          {!online ? (
            <p className="text-[11px] leading-relaxed text-rose">
              You are offline — the installed app still opens from this device.
            </p>
          ) : null}
        </div>
      </div>
    </Card>
  )
}
