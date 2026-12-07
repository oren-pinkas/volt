import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteWorkout, getWorkout } from '../db/repo'
import { useCatalog } from '../catalog/catalog'
import { TopBar } from '../components/TopBar'
import { ExerciseThumb } from '../components/ExerciseThumb'
import { summary } from '../components/format'

export function WorkoutScreen() {
  const { workoutId = '' } = useParams()
  const navigate = useNavigate()
  const workout = useLiveQuery(() => getWorkout(workoutId).then((w) => w ?? null), [workoutId])
  const catalog = useCatalog()

  if (workout === undefined) return <TopBar title="…" back="/workouts" />
  if (workout === null) {
    return (
      <>
        <TopBar title="Not found" back="/workouts" />
        <main className="page"><div className="empty">This workout does not exist.</div></main>
      </>
    )
  }

  const byId = new Map(catalog?.map((e) => [e.id, e]))

  return (
    <>
      <TopBar
        title={workout.name}
        back="/workouts"
        actions={<Link className="btn small" to={`/workouts/${workout.id}/edit`}>Edit</Link>}
      />
      <main className="page">
        {workout.entries.length === 0 ? (
          <div className="empty">No exercises yet.</div>
        ) : (
          <ol className="list">
            {workout.entries.map((e, i) => {
              const ex = byId.get(e.exerciseId)
              return (
                <li key={e.id}>
                  <Link className="card" to={`/workouts/${workout.id}/exercises/${e.id}`}>
                    <span className="muted">{i + 1}</span>
                    <ExerciseThumb exercise={ex} />
                    <div className="grow">
                      <strong>{ex?.name ?? e.exerciseId}</strong>
                      <div className="muted">{summary(e)}</div>
                    </div>
                    <span aria-hidden>›</span>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
        <Link className="btn" to={`/workouts/${workout.id}/exercises/new`}>+ Add exercise</Link>
        <button
          className="btn danger"
          onClick={async () => {
            if (confirm(`Delete "${workout.name}"?`)) {
              await deleteWorkout(workout.id)
              navigate('/workouts', { replace: true })
            }
          }}
        >
          Delete workout
        </button>
      </main>
    </>
  )
}
