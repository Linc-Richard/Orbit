import { cn } from '../../lib/cn'
import type { WallpaperSettings } from '../../lib/wallpaper'
import { WallpaperLayers } from './WallpaperRenderer'

export function WallpaperPreview({
  settings,
  imageUrl,
  gradientCss,
  label,
  className,
}: {
  settings: WallpaperSettings
  imageUrl: string | null
  gradientCss: string | null
  label: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative isolate overflow-hidden rounded-xl border border-line bg-bg',
        className,
      )}
    >
      <WallpaperLayers
        settings={settings}
        imageUrl={imageUrl}
        gradientCss={gradientCss}
      />

      <div className="absolute inset-0 flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-md border border-white/15 bg-black/35 px-2 py-0.5 text-[10px] font-medium tracking-[0.16em] text-white/80 uppercase">
            Preview
          </span>
          <span className="max-w-[62%] truncate rounded-md border border-white/15 bg-black/35 px-2 py-0.5 text-[10px] text-white/75">
            {label}
          </span>
        </div>

        <div className="w-full max-w-[230px] rounded-xl border border-white/15 bg-surface/85 p-3 shadow-xl">
          <p className="text-[10px] tracking-[0.18em] text-gold uppercase">
            Today
          </p>
          <p className="mt-1 text-sm font-medium text-ink">
            3 of 5 tasks complete
          </p>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-line">
            <div className="h-full w-3/5 rounded-full bg-gold" />
          </div>
        </div>
      </div>
    </div>
  )
}
