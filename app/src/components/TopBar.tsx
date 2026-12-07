import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function TopBar({ title, back, actions }: { title: string; back?: string; actions?: ReactNode }) {
  return (
    <header className="topbar">
      {back && (
        <Link className="btn small" to={back} aria-label="Back">
          ←
        </Link>
      )}
      <h1>{title}</h1>
      {actions}
    </header>
  )
}
