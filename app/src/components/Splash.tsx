import { useEffect, useState } from 'react'
import { Logo } from './Logo'
import { Icon } from './Icon'

const KEY = 'volt-splash-seen'

// The app is served under a sub-path (import.meta.env.BASE_URL), so Home is that path.
const trim = (p: string) => p.replace(/\/+$/, '')
const isHome = (pathname: string) => trim(pathname) === trim(import.meta.env.BASE_URL)

/** Shown once per launch, only when the app opens on Home. Tap, Enter or Space to enter. */
export function Splash() {
  const [open, setOpen] = useState(() => {
    if (sessionStorage.getItem(KEY)) return false
    sessionStorage.setItem(KEY, '1')
    return isHome(location.pathname)
  })
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  if (!open) return null
  return (
    <button type="button" className="splash" aria-label="Open Volt" onClick={() => setOpen(false)}>
      <span className="splash-glow" aria-hidden="true" />
      <span className="splash-ring splash-ring-a" aria-hidden="true" />
      <span className="splash-ring splash-ring-b" aria-hidden="true" />
      <span className="splash-center">
        <Logo size={176} className="splash-logo" />
        <span className="splash-name">
          <span className="splash-wordmark">VOLT</span>
          <span className="splash-tag">Know your next set.</span>
        </span>
      </span>
      <span className="splash-tap">
        <span>Tap to start</span>
        <Icon name="arrow" size={18} />
      </span>
    </button>
  )
}
