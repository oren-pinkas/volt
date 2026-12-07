import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router-dom'
import { addEntry, getWorkout, updateEntry } from '../db/repo'
import { filterCatalog, imageUrl, muscleGroups, useCatalog, type CatalogExercise } from '../catalog/catalog'
import { TopBar } from '../components/TopBar'
import { ExerciseThumb } from '../components/ExerciseThumb'
import { titleCase } from '../components/format'

function Picker({ catalog, onPick }: { catalog: CatalogExercise[]; onPick: (e: CatalogExercise) => void }) {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<string | null>(null)
  const muscles = useMemo(() => muscleGroups(catalog), [catalog])
  const results = useMemo(() => filterCatalog(catalog, query, muscle), [catalog, query, muscle])
  const shown = results.slice(0, 60)

  return (
    <>
      <input
        type="search"
        placeholder="Search exercises"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search exercises"
      />
      <div className="chips" role="group" aria-label="Muscle group">
        <button className="chip" aria-pressed={muscle === null} onClick={() => setMuscle(null)}>All</button>
        {muscles.map((m) => (
          <button key={m} className="chip" aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>
            {titleCase(m)}
          </button>
        ))}
      </div>
      <div className="muted" aria-live="polite">
        {results.length} exercise{results.length === 1 ? '' : 's'}
        {results.length > shown.length ? ` — showing first ${shown.length}, refine your search` : ''}
      </div>
      <ul className="list">
        {shown.map((e) => (
          <li key={e.id}>
            <button className="card" style={{ width: '100%', textAlign: 'left', display: 'flex', gap: 'var(--space-3)', alignItems: 'center', font: 'inherit', cursor: 'pointer' }} onClick={() => onPick(e)}>
              <ExerciseThumb exercise={e} />
              <div className="grow">
                <strong>{e.name}</strong>
                <div className="muted">{e.primaryMuscles.map(titleCase).join(', ')}{e.equipment ? ` · ${titleCase(e.equipment)}` : ''}</div>
              </div>
            </button>
          </li>
        ))}
      </ul>
      {results.length === 0 && <div className="empty">No match.</div>}
    </>
  )
}

export function ExerciseEditScreen() {
  const { workoutId = '', entryId } = useParams()
  const isNew = !entryId
  const navigate = useNavigate()
  const catalog = useCatalog()
  const workout = useLiveQuery(() => getWorkout(workoutId).then((w) => w ?? null), [workoutId])
  const existing = workout?.entries.find((e) => e.id === entryId)

  const [exerciseId, setExerciseId] = useState<string | null>(null)
  const [sets, setSets] = useState('3')
  const [reps, setReps] = useState('10')
  const [weight, setWeight] = useState('0')
  const [perSide, setPerSide] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (existing) {
      setExerciseId(existing.exerciseId)
      setSets(String(existing.sets))
      setReps(String(existing.reps))
      setWeight(String(existing.weightKg))
      setPerSide(existing.perSide)
    }
  }, [existing?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const back = isNew ? `/workouts/${workoutId}/edit` : `/workouts/${workoutId}/exercises/${entryId}`
  const exercise = catalog?.find((e) => e.id === exerciseId)

  if (workout === undefined || !catalog) return <TopBar title="…" back={back} />
  if (workout === null || (!isNew && !existing)) {
    return (
      <>
        <TopBar title="Not found" back="/workouts" />
        <main className="page"><div className="empty">This exercise does not exist.</div></main>
      </>
    )
  }

  async function save() {
    const s = Number(sets), r = Number(reps), w = Number(weight)
    if (!exerciseId) return setError('Pick an exercise first.')
    if (!Number.isInteger(s) || s < 1) return setError('Sets must be a whole number, 1 or more.')
    if (!Number.isInteger(r) || r < 1) return setError('Reps must be a whole number, 1 or more.')
    if (!Number.isFinite(w) || w < 0) return setError('Weight must be 0 or more.')
    const data = { exerciseId, sets: s, reps: r, weightKg: w, perSide }
    if (isNew) await addEntry(workoutId, data)
    else await updateEntry(workoutId, entryId!, data)
    navigate(isNew ? `/workouts/${workoutId}/edit` : `/workouts/${workoutId}/exercises/${entryId}`, { replace: true })
  }

  return (
    <>
      <TopBar title={isNew ? 'Add exercise' : 'Edit exercise'} back={back} />
      <main className="page">
        {!exerciseId || !exercise ? (
          <Picker catalog={catalog} onPick={(e) => setExerciseId(e.id)} />
        ) : (
          <>
            <div className="card row">
              {exercise.images[0] && <img className="thumb" src={imageUrl(exercise.images[0])} alt="" />}
              <div className="grow">
                <strong>{exercise.name}</strong>
                <div className="muted">{exercise.primaryMuscles.map(titleCase).join(', ')}</div>
              </div>
              <button className="btn small" onClick={() => setExerciseId(null)}>Change</button>
            </div>
            <div className="grid3">
              <label className="field">Sets
                <input type="number" inputMode="numeric" min={1} value={sets} onChange={(e) => setSets(e.target.value)} />
              </label>
              <label className="field">Reps
                <input type="number" inputMode="numeric" min={1} value={reps} onChange={(e) => setReps(e.target.value)} />
              </label>
              <label className="field">Weight (kg)
                <input type="number" inputMode="decimal" min={0} step={0.5} value={weight} onChange={(e) => setWeight(e.target.value)} />
              </label>
            </div>
            <label className="check">
              <input type="checkbox" checked={perSide} onChange={(e) => setPerSide(e.target.checked)} />
              Per side
            </label>
            {error && <div className="error" role="alert">{error}</div>}
            <button className="btn primary" onClick={save}>Save</button>
          </>
        )}
      </main>
    </>
  )
}
