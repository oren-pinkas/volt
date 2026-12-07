import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { listWorkouts } from '../db/repo'
import { TopBar } from '../components/TopBar'

export function HomeScreen() {
  const workouts = useLiveQuery(() => listWorkouts(), [])
  const last = workouts?.[0]
  return (
    <>
      <TopBar title="Volt" />
      <main className="page">
        <h2>Ready to train?</h2>
        <Link className="btn primary" to="/workouts">My workouts</Link>
        {last && (
          <Link className="card" to={`/workouts/${last.id}`}>
            <div className="grow">
              <div className="muted">Last workout</div>
              <strong>{last.name}</strong>
              <div className="muted">{last.entries.length} exercises</div>
            </div>
            <span aria-hidden>›</span>
          </Link>
        )}
        <div className="card muted">Weekly progress — coming later.</div>
      </main>
    </>
  )
}
