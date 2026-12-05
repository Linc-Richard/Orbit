import { Segmented, Switch } from '../ui'
import type { WallpaperFit, WallpaperSettings } from '../../lib/wallpaper'

const FIT_OPTIONS: { value: WallpaperFit; label: string }[] = [
  { value: 'cover', label: 'Cover' },
  { value: 'contain', label: 'Contain' },
  { value: 'stretch', label: 'Stretch' },
  { value: 'center', label: 'Center' },
]

function RangeControl({
  label,
  value,
  min,
  max,
  step = 1,
  suffix,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  suffix: string
  onChange: (value: number) => void
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium tracking-wide text-muted uppercase">
          {label}
        </span>
        <span className="text-xs text-ink tabular-nums">
          {value}
          {suffix}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full cursor-pointer accent-gold"
      />
    </label>
  )
}

export function BackgroundSettings({
  value,
  onChange,
}: {
  value: WallpaperSettings
  onChange: (patch: Partial<WallpaperSettings>) => void
}) {
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-[11px] font-medium tracking-wide text-muted uppercase">
          Background display
        </p>
        <Segmented
          ariaLabel="Background display"
          className="w-full"
          value={value.fit}
          onChange={(fit) => onChange({ fit })}
          options={FIT_OPTIONS}
        />
        <p className="mt-1.5 text-[11px] leading-relaxed text-faint">
          Cover fills the screen. Contain shows the whole image. Stretch and
          Center keep its original framing.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <RangeControl
          label="Blur"
          value={value.blur}
          min={0}
          max={24}
          suffix=" px"
          onChange={(blur) => onChange({ blur })}
        />
        <RangeControl
          label="Brightness"
          value={value.brightness}
          min={50}
          max={130}
          suffix="%"
          onChange={(brightness) => onChange({ brightness })}
        />
        <RangeControl
          label="Opacity"
          value={value.opacity}
          min={0}
          max={100}
          suffix="%"
          onChange={(opacity) => onChange({ opacity })}
        />
        <RangeControl
          label="Dark overlay"
          value={value.overlay}
          min={0}
          max={90}
          suffix="%"
          onChange={(overlay) => onChange({ overlay })}
        />
      </div>

      <div className="flex items-start justify-between gap-4 rounded-xl border border-line bg-elevated/60 p-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink">Gradient overlay</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            Softens the edges and keeps interface text readable.
          </p>
        </div>
        <Switch
          label="Gradient overlay"
          checked={value.gradient}
          onChange={(gradient) => onChange({ gradient })}
        />
      </div>
    </div>
  )
}
