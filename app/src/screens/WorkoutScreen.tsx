import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router-dom'
import { getWorkout, markOpened } from '../db/repo'
import { useCatalogMap } from '../catalog/catalog'
import { BackLink } from '../components/Layout'
import { Icon } from '../components/Icon'
import { Thumb } from '../components/Photo'
import { Dose } from '../components/Dose'
import { totalSets } from '../components/format'
import { workoutMuscles } from '../components/workoutInfo'

export function WorkoutScreen() {
  const { workoutId = '' } = useParams()
  const workout = useLiveQuery(() => getWorkout(workoutId).then((w) => w ?? null), [workoutId])
  const byId = useCatalogMap()
  const exists = workout != null

  // Opening the workout feeds Home's "Up next" / "Last opened".
  useEffect(() => {
    if (exists) void markOpened(workoutId)
  }, [exists, workoutId])

  if (workout === undefined) return <main className="page" />
  if (workout === null) {
    return (
      <main className="page">
        <header className="bar">
          <BackLink to="/workouts" label="Back to workouts" />
        </header>
        <p className="empty">This workout does not exist.</p>
      </main>
    )
  }

  const muscles = workoutMuscles(workout, byId)

  return (
    <>
      <div className="glow glow-right" aria-hidden="true" />
      <main className="page page-detail">
        <header className="bar">
          <BackLink to="/workouts" label="Back to workouts" />
          <Link className="btn-small" to={`/workouts/${workout.id}/edit`}>
            <Icon name="edit" size={17} stroke={2.2} />
            <span>Edit</span>
          </Link>
        </header>

        <div className="title-block">
          <h1 className="screen-title" dir="auto">{workout.name}</h1>
          <p className="hero-meta">
            <strong>{workout.entries.length}</strong> {workout.entries.length === 1 ? 'exercise' : 'exercises'} ·{' '}
            <strong>{totalSets(workout.entries)}</strong> {totalSets(workout.entries) === 1 ? 'set' : 'sets'}
            {muscles.length > 0 && ` · ${muscles.slice(0, 3).join(', ')}`}
          </p>
        </div>

        {workout.entries.length === 0 ? (
          <p className="empty">No exercises yet.</p>
        ) : (
          <ol className="rows">
            {workout.entries.map((e, i) => {
              const ex = byId.get(e.exerciseId)
              return (
                <li key={e.id}>
                  <Link className="row" to={`/workouts/${workout.id}/exercises/${e.id}`}>
                    <span className="idx">{i + 1}</span>
                    <Thumb exercise={ex} />
                    <span className="row-text">
                      <span className="row-name">{ex?.name ?? e.exerciseId}</span>
                      <Dose entry={e} />
                    </span>
                    <span className="chev">
                      <Icon name="chevron" size={18} />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}

        <Link className="dashed" to={`/workouts/${workout.id}/exercises/new`} state={{ from: 'view' }}>
          <Icon name="plus" stroke={2.6} />
          <span>Add exercise</span>
        </Link>
      </main>
    </>
  )
}
