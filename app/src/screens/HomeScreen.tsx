import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { listWorkouts } from '../db/repo'
import { lastOpened, upNext } from '../db/upNext'
import { useCatalogMap } from '../catalog/catalog'
import { USER_NAME } from '../config'
import { BoltIcon, Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { totalSets } from '../components/format'
import { workoutMuscles } from '../components/workoutInfo'

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function greeting(h: number) {
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function HomeScreen() {
  const workouts = useLiveQuery(() => listWorkouts(), [])
  const byId = useCatalogMap()
  const now = new Date()
  const next = workouts && upNext(workouts)
  const last = workouts && lastOpened(workouts)

  return (
    <>
      <div className="glow glow-right" aria-hidden="true" />
      <main className="page page-tab">
        <header className="home-head">
          <div className="brand">
            <Logo size={30} />
            <span className="brand-name">VOLT</span>
          </div>
          <span className="meta">{now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
        </header>

        <div className="greeting">
          <p>{greeting(now.getHours())},</p>
          <h1>{USER_NAME}</h1>
        </div>

        {workouts && !next && (
          <section className="hero" aria-label="Up next">
            <div className="hero-glow" aria-hidden="true" />
            <h2 className="card-title">No workouts yet</h2>
            <p className="hero-meta">Create your first workout to get started.</p>
            <Link className="btn-primary" to="/workouts/new">
              <span>New workout</span>
              <Icon name="plus" stroke={2.6} />
            </Link>
          </section>
        )}

        {next && (
          <section className="hero" aria-label="Up next">
            <div className="hero-glow" aria-hidden="true" />
            <div className="eyebrow">
              <BoltIcon />
              <span>Up next</span>
            </div>
            <h2 className="hero-title" dir="auto">{next.name}</h2>
            <p className="hero-meta">
              <strong>{next.entries.length}</strong> {next.entries.length === 1 ? 'exercise' : 'exercises'} ·{' '}
              <strong>{totalSets(next.entries)}</strong> {totalSets(next.entries) === 1 ? 'set' : 'sets'}
            </p>
            <div className="chips-row">
              {workoutMuscles(next, byId).slice(0, 3).map((m) => (
                <span key={m} className="tag">{m}</span>
              ))}
            </div>
            <Link className="btn-primary" to={`/workouts/${next.id}`}>
              <span>Open workout</span>
              <Icon name="arrow" stroke={2.6} />
            </Link>
          </section>
        )}

        {last && (
          <Link className="last-row" to={`/workouts/${last.id}`}>
            <span className="tile-icon">
              <Icon name="clock" size={22} stroke={2} />
            </span>
            <span className="last-text">
              <span className="label">Last opened</span>
              <span className="last-name" dir="auto">{last.name}</span>
            </span>
            <span className="chev">
              <Icon name="chevron" size={18} />
            </span>
          </Link>
        )}

        <section className="coming" aria-label="Weekly progress, coming soon">
          <div className="coming-head">
            <span>Weekly progress</span>
            <span className="pill-outline">Coming soon</span>
          </div>
          <div className="days">
            {DAYS.map((d, i) => (
              <div key={i} className="day">
                <span className="day-dot" />
                <span>{d}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  )
}
