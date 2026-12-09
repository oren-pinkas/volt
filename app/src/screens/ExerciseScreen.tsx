import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getWorkout } from '../db/repo'
import type { ExerciseEntry, Workout } from '../db/types'
import { imageUrl, useCatalogExercise, type CatalogExercise } from '../catalog/catalog'
import { monoOf, muscleLabel } from '../catalog/muscles'
import { BackLink } from '../components/Layout'
import { Icon } from '../components/Icon'
import { isBodyweight, kg, titleCase } from '../components/format'

function ExerciseView({ workout, index }: { workout: Workout; index: number }) {
  const navigate = useNavigate()
  const entry: ExerciseEntry = workout.entries[index]
  const exercise = useCatalogExercise(entry.exerciseId)
  const [frame, setFrame] = useState(0) // 0 = Start photo, 1 = Finish photo
  const base = `/workouts/${workout.id}`
  const total = workout.entries.length
  const next = workout.entries[index + 1]
  const prev = workout.entries[index - 1]
  const nextExercise = useCatalogExercise(next?.exerciseId)
  const go = (e: ExerciseEntry) => navigate(`${base}/exercises/${e.id}`, { replace: true })

  const ex: CatalogExercise | null | undefined = exercise
  const name = ex?.name ?? (ex === undefined ? '…' : entry.exerciseId)
  const images = ex?.images ?? []
  const bw = isBodyweight(entry)

  return (
    <>
      <main className="page page-exercise">
        <div className="hero-photo">
          {images.map((p, i) => (
            <img key={p} className="hero-img" src={imageUrl(p)} alt="" style={{ opacity: i === frame ? 1 : 0 }} />
          ))}
          {images.length === 0 && <span className="hero-mono">{monoOf(ex?.primaryMuscles ?? [])}</span>}
          <div className="hero-tint" aria-hidden="true" />
          <div className="hero-shade" aria-hidden="true" />
          {images.length > 1 && (
            <div className="seg" role="group" aria-label="Photo">
              <button type="button" aria-pressed={frame === 0} onClick={() => setFrame(0)}>Start</button>
              <button type="button" aria-pressed={frame === 1} onClick={() => setFrame(1)}>Finish</button>
            </div>
          )}
        </div>

        <div className="ex-pad ex-head">
          <h1 className="exercise-title">{name}</h1>
          {ex && (
            <div className="chips-row">
              {ex.primaryMuscles[0] && <span className="tag tag-primary">{muscleLabel(ex.primaryMuscles[0])}</span>}
              {ex.secondaryMuscles.map((m) => (
                <span key={m} className="tag tag-outline">{muscleLabel(m)}</span>
              ))}
              {ex.equipment && <span className="tag tag-neutral">{titleCase(ex.equipment)}</span>}
            </div>
          )}
        </div>

        <div className="ex-pad stats">
          <div className="tile"><span className="label">Sets</span><span className="num">{entry.sets}</span><span className="cap">sets</span></div>
          <div className="tile"><span className="label">Reps</span><span className="num">{entry.reps}</span><span className="cap">per set</span></div>
          <div className="tile tile-accent">
            <span className="label">Weight</span>
            <span className="num">{bw ? 'BW' : kg(entry.weightKg)}</span>
            <span className="cap cap-accent">{bw ? 'bodyweight' : entry.perSide ? 'kg per side' : 'kg'}</span>
          </div>
        </div>

        {ex && ex.instructions.length > 0 && (
          <section className="ex-pad howto">
            <h2 className="label">How to</h2>
            <ol>
              {ex.instructions.map((s, i) => (
                <li key={i}>
                  <span className="step-n" aria-hidden="true">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>

      <header className="float-top">
        <BackLink to={base} label={`Back to ${workout.name}`} />
        <span className="pos-pill">{index + 1} of {total} · <bdi>{workout.name}</bdi></span>
        <Link className="icon-btn icon-btn-accent" to={`${base}/exercises/${entry.id}/edit`} aria-label="Edit exercise">
          <Icon name="edit" size={18} stroke={2.2} />
        </Link>
      </header>

      <div className="dock">
        <div className="pager">
          <button type="button" className="pager-prev" aria-label="Previous exercise" disabled={!prev} onClick={() => prev && go(prev)}>
            <Icon name="back" />
          </button>
          {next ? (
            <button type="button" className="pager-next" onClick={() => go(next)}>
              <span className="pager-text">
                <span className="pager-eyebrow">Next</span>
                <span className="pager-name">{nextExercise?.name ?? '…'}</span>
              </span>
              <Icon name="arrow" stroke={2.6} />
            </button>
          ) : (
            <Link className="pager-next pager-last" to={base}>Last one. Back to workout</Link>
          )}
        </div>
      </div>
    </>
  )
}

export function ExerciseScreen() {
  const { workoutId = '', entryId = '' } = useParams()
  const workout = useLiveQuery(() => getWorkout(workoutId).then((w) => w ?? null), [workoutId])
  const index = workout ? workout.entries.findIndex((e) => e.id === entryId) : -1

  if (workout === undefined) return <main className="page" />
  if (!workout || index < 0) {
    return (
      <main className="page">
        <header className="bar">
          <BackLink to={workout ? `/workouts/${workoutId}` : '/workouts'} />
        </header>
        <p className="empty">This exercise does not exist.</p>
      </main>
    )
  }
  return <ExerciseView key={entryId} workout={workout} index={index} />
}
