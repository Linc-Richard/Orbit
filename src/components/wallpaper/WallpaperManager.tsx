import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { Badge, Button, Card, CardHeader } from '../ui'
import { useToast } from '../Toast'
import { cn } from '../../lib/cn'
import {
  WALLPAPERS,
  wallpaperLabel,
  wallpaperSource,
} from '../../lib/wallpaper'
import type { BuiltinWallpaper, WallpaperSettings } from '../../lib/wallpaper'
import { useWallpaper } from '../../store/WallpaperStore'
import { BackgroundSettings } from './BackgroundSettings'
import { WallpaperPreview } from './WallpaperPreview'
import { WallpaperUploader } from './WallpaperUploader'

function WallpaperTile({
  label,
  selected,
  onSelect,
  children,
}: {
  label: string
  selected: boolean
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        'group relative aspect-[16/10] overflow-hidden rounded-lg border text-left transition-colors focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none',
        selected
          ? 'border-gold ring-1 ring-gold/40'
          : 'border-line hover:border-strong',
      )}
    >
      {children}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 p-1.5 text-[9px] leading-tight font-medium text-white/85">
        {label}
      </span>
      {selected ? (
        <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-gold text-goldink">
          <Check className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      ) : null}
    </button>
  )
}

function BuiltinThumb({ wallpaper }: { wallpaper: BuiltinWallpaper }) {
  if (wallpaper.kind === 'image' && wallpaper.src) {
    return (
      <img
        src={wallpaper.src}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />
    )
  }
  return (
    <div
      className="absolute inset-0"
      style={{ background: wallpaper.css }}
      aria-hidden="true"
    />
  )
}

export function WallpaperManager() {
  const {
    settings: applied,
    customUrl,
    hasCustom,
    applyWallpaper,
    removeWallpaper,
  } = useWallpaper()
  const { push } = useToast()

  const [draft, setDraft] = useState<WallpaperSettings>(applied)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [pendingUrl, setPendingUrl] = useState<string | null>(null)
  const pendingRef = useRef<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(
    () => () => {
      if (pendingRef.current) URL.revokeObjectURL(pendingRef.current)
    },
    [],
  )

  const update = (patch: Partial<WallpaperSettings>) => {
    setDraft((current) => ({ ...current, ...patch }))
  }

  const clearPending = () => {
    if (pendingRef.current) {
      URL.revokeObjectURL(pendingRef.current)
      pendingRef.current = null
    }
    setPendingFile(null)
    setPendingUrl(null)
  }

  const chooseBuiltin = (wallpaper: BuiltinWallpaper) => {
    clearPending()
    setDraft((current) => ({
      ...current,
      mode: 'builtin',
      builtinId: wallpaper.id,
    }))
  }

  const chooseCustom = () => {
    setDraft((current) => ({ ...current, mode: 'custom', builtinId: null }))
  }

  const chooseDefault = () => {
    clearPending()
    setDraft((current) => ({
      ...current,
      mode: 'default',
      builtinId: null,
    }))
  }

  const handleUpload = (file: File, url: string) => {
    if (pendingRef.current) URL.revokeObjectURL(pendingRef.current)
    pendingRef.current = url
    setPendingFile(file)
    setPendingUrl(url)
    setDraft((current) => ({ ...current, mode: 'custom', builtinId: null }))
  }

  const source = wallpaperSource(draft, customUrl)
  const previewImage = pendingUrl ?? source.imageUrl
  const previewGradient = pendingUrl ? null : source.gradientCss
  const previewLabel = pendingFile ? 'Your upload' : source.label
  const customThumb = pendingUrl ?? customUrl

  const dirty =
    Boolean(pendingFile) ||
    JSON.stringify(draft) !== JSON.stringify(applied)

  const apply = async () => {
    if (!dirty || saving) return
    setSaving(true)
    try {
      await applyWallpaper(draft, pendingFile ?? undefined)
      if (pendingRef.current) {
        URL.revokeObjectURL(pendingRef.current)
        pendingRef.current = null
      }
      setPendingFile(null)
      setPendingUrl(null)
      push({
        title: 'Wallpaper applied',
        description: `${wallpaperLabel(draft)} · saved on this device`,
        variant: 'success',
      })
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    clearPending()
    await removeWallpaper()
    setDraft({ ...applied, mode: 'default', builtinId: null })
  }

  return (
    <Card className="min-w-0 p-5">
      <CardHeader
        title="Background & Wallpaper"
        subtitle="Appearance · choose the atmosphere ORBIT runs in"
        action={<Badge tone="gold">{wallpaperLabel(applied)}</Badge>}
      />

      <div className="mt-4 grid gap-5 xl:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <WallpaperPreview
            settings={draft}
            imageUrl={previewImage}
            gradientCss={previewGradient}
            label={previewLabel}
            className="aspect-[4/3] sm:aspect-[16/9]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={dirty ? 'primary' : 'secondary'}
              disabled={!dirty || saving}
              onClick={() => void apply()}
            >
              <Check className="h-4 w-4" />
              {saving ? 'Applying…' : dirty ? 'Apply wallpaper' : 'Applied'}
            </Button>
            <Button
              variant="ghost"
              disabled={applied.mode === 'default' && !hasCustom}
              onClick={() => void remove()}
            >
              <RotateCcw className="h-4 w-4" />
              Remove wallpaper
            </Button>
            <span role="status" className="text-[11px] text-faint">
              {applied.mode === 'default' && draft.mode === 'default'
                ? 'Default ORBIT background in use.'
                : dirty
                  ? 'Preview only — apply to use it everywhere.'
                  : 'Active across every ORBIT page.'}
            </span>
          </div>

          <WallpaperUploader onSelect={handleUpload} />

          <p className="text-[11px] leading-relaxed text-faint">
            Wallpapers stay fixed while you move between sections and never
            block buttons or panels.
          </p>
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium tracking-wide text-muted uppercase">
                Wallpapers
              </p>
              <span className="text-[11px] text-faint">
                {WALLPAPERS.length} included
              </span>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-3">
              <WallpaperTile
                label="ORBIT default"
                selected={draft.mode === 'default'}
                onSelect={chooseDefault}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(120% 120% at 50% 0%, #16202c 0%, #090d13 70%)',
                  }}
                />
              </WallpaperTile>

              {WALLPAPERS.map((wallpaper) => (
                <WallpaperTile
                  key={wallpaper.id}
                  label={wallpaper.label}
                  selected={
                    draft.mode === 'builtin' &&
                    draft.builtinId === wallpaper.id
                  }
                  onSelect={() => chooseBuiltin(wallpaper)}
                >
                  <BuiltinThumb wallpaper={wallpaper} />
                </WallpaperTile>
              ))}

              {customThumb ? (
                <WallpaperTile
                  label={pendingFile ? 'Your upload' : 'Your image'}
                  selected={draft.mode === 'custom'}
                  onSelect={chooseCustom}
                >
                  <img
                    src={customThumb}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </WallpaperTile>
              ) : null}
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <BackgroundSettings value={draft} onChange={update} />
          </div>
        </div>
      </div>
    </Card>
  )
}
