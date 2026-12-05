import { cn } from '../../lib/cn'
import type { WallpaperFit, WallpaperSettings } from '../../lib/wallpaper'
import { wallpaperSource } from '../../lib/wallpaper'
import { useWallpaper } from '../../store/WallpaperStore'

function fitToSize(fit: WallpaperFit): string {
  if (fit === 'contain') return 'contain'
  if (fit === 'stretch') return '100% 100%'
  if (fit === 'center') return 'auto'
  return 'cover'
}

export function WallpaperLayers({
  settings,
  imageUrl,
  gradientCss,
  className,
}: {
  settings: WallpaperSettings
  imageUrl: string | null
  gradientCss: string | null
  className?: string
}) {
  const hasWallpaper = Boolean(imageUrl || gradientCss)
  const filter = `blur(${settings.blur}px) brightness(${settings.brightness}%)`

  return (
    <div className={cn('absolute inset-0 overflow-hidden', className)}>
      {imageUrl ? (
        <div
          className="absolute -inset-10"
          style={{
            backgroundImage: `url("${imageUrl}")`,
            backgroundSize: fitToSize(settings.fit),
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: settings.opacity / 100,
            filter,
          }}
        />
      ) : gradientCss ? (
        <div
          className="absolute -inset-10"
          style={{
            background: gradientCss,
            opacity: settings.opacity / 100,
            filter,
          }}
        />
      ) : (
        <>
          <div className="absolute inset-0 bg-bg" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(120% 120% at 50% 0%, rgba(210, 180, 122, 0.05) 0%, transparent 60%)',
            }}
          />
        </>
      )}

      {hasWallpaper && settings.gradient ? (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(155deg, rgba(4, 7, 11, 0.48) 0%, rgba(4, 7, 11, 0.06) 46%, rgba(4, 7, 11, 0.56) 100%)',
          }}
        />
      ) : null}

      {hasWallpaper ? (
        <div
          className="absolute inset-0"
          style={{ background: `rgba(4, 7, 11, ${settings.overlay / 100})` }}
        />
      ) : null}
    </div>
  )
}

export function WallpaperRenderer() {
  const { settings, customUrl } = useWallpaper()
  const source = wallpaperSource(settings, customUrl)

  if (source.kind === 'default') return null

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <WallpaperLayers
        settings={settings}
        imageUrl={source.imageUrl}
        gradientCss={source.gradientCss}
      />
    </div>
  )
}
