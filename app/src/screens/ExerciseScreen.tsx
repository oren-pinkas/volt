import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getWorkout, removeEntry } from '../db/repo'
import { imageUrl, useCatalogExercise } from '../catalog/catalog'
import { TopBar } from '../components/TopBar'
import { titleCase, weightLabel } from '../components/format'

export function ExerciseScreen() {
  const { workoutId = '', entryId = '' } = useParams()
  const navigate = useNavigate()
  const workout = useLiveQuery(() => getWorkout(workoutId).then((w) => w ?? null), [workoutId])
  const entry = workout?.entries.find((e) => e.id === entryId)
  const exercise = useCatalogExercise(entry?.exerciseId)
  const back = `/workouts/${workoutId}`

  if (workout === undefined) return <TopBar title="…" back={back} />
  if (!workout || !entry) {
    return (
      <>
        <TopBar title="Not found" back={back} />
        <main className="page"><div className="empty">This exercise does not exist.</div></main>
      </>
    )
  }

  return (
    <>
      <TopBar
        title={exercise?.name ?? entry.exerciseId}
        back={back}
        actions={<Link className="btn small" to={`${back}/exercises/${entry.id}/edit`}>Edit</Link>}
      />
      <main className="page">
        {exercise && exercise.images.length > 0 && (
          <div className={exercise.images.length > 1 ? 'hero-pair' : undefined}>
            {exercise.images.map((p) => (
              <img key={p} className="hero" src={imageUrl(p)} alt={exercise.name} />
            ))}
          </div>
        )}
        <div className="card stat">
          <div><strong>{entry.sets}</strong><span className="muted">sets</span></div>
          <div><strong>{entry.reps}</strong><span className="muted">reps</span></div>
          <div><strong>{weightLabel(entry)}</strong><span className="muted">weight</span></div>
        </div>
        {exercise && (
          <div className="row wrap">
            {exercise.primaryMuscles.map((m) => <span key={m} className="pill">{titleCase(m)}</span>)}
            {exercise.equipment && <span className="pill">{titleCase(exercise.equipment)}</span>}
          </div>
        )}
        {exercise && exercise.instructions.length > 0 && (
          <details>
            <summary>How to</summary>
            <ol>{exercise.instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
          </details>
        )}
        <button
          className="btn danger"
          onClick={async () => {
            if (confirm('Remove this exercise from the workout?')) {
              await removeEntry(workout.id, entry.id)
              navigate(back, { replace: true })
            }
          }}
        >
          Remove from workout
        </button>
      </main>
    </>
  )
}
