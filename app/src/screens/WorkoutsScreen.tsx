import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { listWorkouts } from '../db/repo'
import { TopBar } from '../components/TopBar'

export function WorkoutsScreen() {
  const workouts = useLiveQuery(() => listWorkouts(), [])
  return (
    <>
      <TopBar title="Workouts" actions={<Link className="btn small primary" to="/workouts/new">+ New</Link>} />
      <main className="page">
        {workouts === undefined ? null : workouts.length === 0 ? (
          <div className="empty">No workouts yet. Create your first one.</div>
        ) : (
          <ul className="list">
            {workouts.map((w) => (
              <li key={w.id}>
                <Link className="card" to={`/workouts/${w.id}`}>
                  <div className="grow">
                    <strong>{w.name}</strong>
                    <div className="muted">{w.entries.length} exercises</div>
                  </div>
                  <span aria-hidden>›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}
