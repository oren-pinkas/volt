import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { listWorkouts } from '../db/repo'
import { upNext } from '../db/upNext'
import { useCatalogMap } from '../catalog/catalog'
import { Icon } from '../components/Icon'
import { plural, totalSets } from '../components/format'
import { workoutMuscles } from '../components/workoutInfo'

export function WorkoutsScreen() {
  const workouts = useLiveQuery(() => listWorkouts(), [])
  const byId = useCatalogMap()
  const nextId = workouts && upNext(workouts)?.id

  return (
    <>
      <div className="glow glow-left" aria-hidden="true" />
      <main className="page page-tab page-tab-lists">
        <header className="list-head">
          <h1 className="screen-title">Workouts</h1>
          <div className="head-actions">
            {workouts && <span className="count">{workouts.length} saved</span>}
            <Link className="btn-small" to="/import">Import</Link>
          </div>
        </header>

        {workouts && workouts.length > 0 && (
          <ul className="cards">
            {workouts.map((w, i) => {
              const isNext = w.id === nextId
              return (
                <li key={w.id}>
                  <Link className={`wcard${isNext ? ' wcard-next' : ''}`} to={`/workouts/${w.id}`}>
                    <span className="wcard-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <span className="wcard-body">
                      {isNext && <span className="up-next-chip">Up next</span>}
                      <span className="card-title" dir="auto">{w.name}</span>
                      <span className="wcard-meta">
                        {plural(w.entries.length, 'exercise')} · {plural(totalSets(w.entries), 'set')}
                      </span>
                      <span className="wcard-muscles">{workoutMuscles(w, byId).slice(0, 4).join(' · ')}</span>
                    </span>
                    <span className="chev">
                      <Icon name="chevron" />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
        {workouts && workouts.length === 0 && <p className="empty">No workouts yet. Create your first one.</p>}

        <Link className="dashed" to="/workouts/new">
          <Icon name="plus" stroke={2.6} />
          <span>New workout</span>
        </Link>
      </main>
    </>
  )
}
