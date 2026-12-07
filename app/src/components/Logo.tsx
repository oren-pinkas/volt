import { useId } from 'react'

/** The Volt mark: a V whose right arm is a lightning bolt (design/logo.svg). */
export function Logo({ size, className }: { size: number; className?: string }) {
  const id = useId()
  return (
    <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 512 512">
      <defs>
        <linearGradient id={id} x1="80" y1="80" x2="440" y2="440" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'var(--lime-bright)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--volt)' }} />
          <stop offset="1" style={{ stopColor: 'var(--mint)' }} />
        </linearGradient>
      </defs>
      <path d="M70 92 H170 L262 300 L238 396 Z" fill={`url(#${id})`} />
      <path d="M342 92 H442 L384 216 H436 L256 432 L304 284 H262 Z" fill={`url(#${id})`} />
    </svg>
  )
}
