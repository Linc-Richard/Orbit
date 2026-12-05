import { useState } from 'react'
import { cn } from '../../lib/cn'

/**
 * The ORBIT identity: a glowing core inside two counter-rotating orbits.
 * It breathes while idle and deepens briefly when tapped. Motion is pure CSS,
 * so reduced-motion users get the same shape, completely still.
 */
export function OrbitLogo({
  size = 36,
  className,
}: {
  size?: number
  className?: string
}) {
  const [excited, setExcited] = useState(false)

  return (
    <span
      aria-hidden="true"
      className={cn('orbit-logo', excited && 'is-excited', className)}
      style={{ width: size, height: size }}
      onPointerDown={() => setExcited(true)}
      onAnimationEnd={(event) => {
        if (event.animationName === 'orbit-logo-pop') setExcited(false)
      }}
    >
      <span className="orbit-logo-halo" />
      <svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        fill="none"
        className="orbit-logo-svg"
      >
        <g transform="rotate(-28 24 24)">
          <g className="orbit-logo-orbit">
            <ellipse
              cx="24"
              cy="24"
              rx="19.2"
              ry="6.8"
              stroke="var(--app-gold)"
              strokeOpacity="0.78"
              strokeWidth="1.25"
            />
            <circle cx="43.4" cy="24" r="2" fill="var(--app-gold)" />
            <circle
              cx="4.6"
              cy="24"
              r="1.2"
              fill="var(--app-gold)"
              fillOpacity="0.5"
            />
          </g>
        </g>
        <g transform="rotate(32 24 24)">
          <g className="orbit-logo-orbit orbit-logo-orbit-slow">
            <ellipse
              cx="24"
              cy="24"
              rx="17"
              ry="10.4"
              stroke="var(--app-gold)"
              strokeOpacity="0.46"
              strokeWidth="1"
            />
            <circle
              cx="41"
              cy="24"
              r="1.5"
              fill="var(--app-gold)"
              fillOpacity="0.7"
            />
          </g>
        </g>
        <circle
          cx="24"
          cy="24"
          r="7.8"
          stroke="var(--app-gold)"
          strokeOpacity="0.1"
          strokeWidth="0.8"
        />
        <circle
          cx="24"
          cy="24"
          r="5.1"
          fill="var(--app-gold)"
          className="orbit-logo-core"
        />
      </svg>
    </span>
  )
}
