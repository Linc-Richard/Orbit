import { useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { Button } from '../ui'
import {
  WALLPAPER_ACCEPT,
  validateWallpaperFile,
} from '../../lib/wallpaper'

export function WallpaperUploader({
  onSelect,
}: {
  /** Receives the validated file and an object URL the caller owns. */
  onSelect: (file: File, url: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  const accept = (file: File) => {
    const problem = validateWallpaperFile(file)
    if (problem) {
      setError(problem)
      return
    }

    setError('')
    setChecking(true)
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setChecking(false)
      onSelect(file, url)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      setChecking(false)
      setError('That image could not be read. Try another JPG, PNG or WEBP file.')
    }
    image.src = url
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          disabled={checking}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus className="h-4 w-4" />
          {checking ? 'Checking image…' : 'Upload or choose image'}
        </Button>
        <span className="text-[11px] text-faint">
          JPG, PNG or WEBP · up to 15 MB
        </span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={WALLPAPER_ACCEPT}
        className="hidden"
        aria-label="Choose a wallpaper image from this device"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) accept(file)
        }}
      />
      <p className="mt-2 text-[11px] leading-relaxed text-faint">
        On a phone this opens your gallery. The image is stored on this device
        only and works offline.
      </p>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-rose">
          {error}
        </p>
      ) : null}
    </div>
  )
}
