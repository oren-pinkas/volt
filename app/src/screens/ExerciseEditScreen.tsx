import { useMemo, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { addEntry, getWorkout, removeEntry, updateEntry } from '../db/repo'
import type { ExerciseEntry } from '../db/types'
import { filterCatalog, useCatalog, type CatalogExercise } from '../catalog/catalog'
import { GROUPS, groupOf, monoOf, type Group } from '../catalog/muscles'
import { BackLink } from '../components/Layout'
import { Icon } from '../components/Icon'
import { MuscleTile } from '../components/Photo'
import { kg, titleCase } from '../components/format'

const metaOf = (e: CatalogExercise) =>
  [e.primaryMuscles[0] && groupOf(e.primaryMuscles[0]), e.equipment && titleCase(e.equipment)].filter(Boolean).join(' · ')

const num = (v: string) => {
  const n = parseFloat(v.replace(',', '.'))
  return Number.isNaN(n) ? 0 : n
}

/* ---------- step 1: choose from the catalog ---------- */

function Picker({ catalog, back, onPick }: { catalog: CatalogExercise[]; back: ReactNode; onPick: (e: CatalogExercise) => void }) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<Group | null>(null)
  const results = useMemo(() => filterCatalog(catalog, query, group), [catalog, query, group])

  return (
    <main className="page page-picker">
      <div className="picker-top">
        <header className="form-bar">
          {back}
          <h1 className="nav-title">Choose exercise</h1>
          <span className="step-count">1 / 2</span>
        </header>
        <div className="search">
          <label className="sr-only" htmlFor="q">Search exercises</label>
          <span className="search-icon"><Icon name="search" stroke={2.2} /></span>
          <input id="q" type="search" placeholder="Search exercises" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        </div>
        <div className="chip-scroll" role="group" aria-label="Muscle group">
          {([null, ...GROUPS] as (Group | null)[]).map((g) => (
            <button key={g ?? 'All'} type="button" className="chip" aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g ?? 'All'}
            </button>
          ))}
        </div>
        <p className="label" aria-live="polite">{results.length} {results.length === 1 ? 'exercise' : 'exercises'}</p>
      </div>
      <ul className="picks">
        {results.map((e) => (
          <li key={e.id}>
            <button type="button" className="pick" onClick={() => onPick(e)}>
              <MuscleTile mono={monoOf(e.primaryMuscles)} />
              <span className="pick-text">
                <span className="pick-name">{e.name}</span>
                <span className="pick-meta">{metaOf(e)}</span>
              </span>
              <span className="chev"><Icon name="chevron" size={18} /></span>
            </button>
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <p className="empty">No exercise matches your search. Try a shorter word, or switch the muscle group back to All.</p>
      )}
    </main>
  )
}

/* ---------- step 2: sets / reps / weight ---------- */

function Stepper(props: {
  id: string
  label: string
  sub?: string
  value: string
  onChange: (v: string) => void
  step: number
  min: number
  decimal?: boolean
  down: string
  up: string
}) {
  const { id, label, sub, value, onChange, step, min, decimal, down, up } = props
  const bump = (d: number) => onChange(kg(Math.max(min, num(value) + d)))
  return (
    <div className="frow">
      <label htmlFor={id} className="frow-label">
        <span>{label}</span>
        {sub && <span className="frow-sub">{sub}</span>}
      </label>
      <span className="stepper-group">
        <button type="button" className="step" onClick={() => bump(-step)} aria-label={down}><Icon name="minus" stroke={2.8} /></button>
        <input id={id} className="val" inputMode={decimal ? 'decimal' : 'numeric'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" />
        <button type="button" className="step" onClick={() => bump(step)} aria-label={up}><Icon name="plus" stroke={2.8} /></button>
      </span>
    </div>
  )
}

function Form(props: {
  exercise: CatalogExercise
  existing: ExerciseEntry | undefined
  workoutId: string
  isNew: boolean
  from: string
  onChange: () => void
}) {
  const { exercise, existing, workoutId, isNew, from, onChange } = props
  const navigate = useNavigate()
  const [sets, setSets] = useState(existing ? String(existing.sets) : '3')
  const [reps, setReps] = useState(existing ? String(existing.reps) : '10')
  const [weight, setWeight] = useState(existing ? kg(existing.weightKg) : '20')
  const [perSide, setPerSide] = useState(existing?.perSide ?? false)
  const [error, setError] = useState('')
  const viewUrl = `/workouts/${workoutId}/exercises/${existing?.id}`

  async function save() {
    const s = num(sets), r = num(reps), w = num(weight)
    if (!Number.isInteger(s) || s < 1) return setError('Sets must be a whole number, 1 or more.')
    if (!Number.isInteger(r) || r < 1) return setError('Reps must be a whole number, 1 or more.')
    if (!Number.isFinite(w) || w < 0) return setError('Weight must be 0 or more.')
    const data = { exerciseId: exercise.id, sets: s, reps: r, weightKg: w, perSide }
    if (isNew) await addEntry(workoutId, data)
    else await updateEntry(workoutId, existing!.id, data)
    navigate(isNew ? from : viewUrl, { replace: true })
  }

  const w = num(weight)
  return (
    <>
      <main className="page page-form page-form-sticky">
        <header className="form-bar">
          {isNew ? (
            <button type="button" className="icon-btn" aria-label="Back to the catalog" onClick={onChange}>
              <Icon name="back" />
            </button>
          ) : (
            <BackLink to={viewUrl} label="Back to the exercise" />
          )}
          <h1 className="nav-title">{isNew ? 'Sets and weight' : 'Edit exercise'}</h1>
          <span className="step-count">{isNew ? '2 / 2' : ''}</span>
        </header>

        <div className="selected">
          <MuscleTile mono={monoOf(exercise.primaryMuscles)} />
          <span className="pick-text">
            <span className="selected-name">{exercise.name}</span>
            <span className="pick-meta">{metaOf(exercise)}</span>
          </span>
          <button type="button" className="text-btn" onClick={onChange}>Change</button>
        </div>

        <div className="frows">
          <Stepper id="sets" label="Sets" value={sets} onChange={setSets} step={1} min={1} down="One set less" up="One set more" />
          <Stepper id="reps" label="Reps" value={reps} onChange={setReps} step={1} min={1} down="One rep less" up="One rep more" />
          <Stepper id="weight" label="Weight" sub="kg" value={weight} onChange={setWeight} step={2.5} min={0} decimal down="2.5 kilos less" up="2.5 kilos more" />
        </div>

        <label className={`side${perSide ? ' side-on' : ''}`} htmlFor="side">
          <span className="check">
            <input id="side" type="checkbox" checked={perSide} onChange={(e) => setPerSide(e.target.checked)} />
            <Icon name="check" size={18} stroke={3.4} />
          </span>
          <span className="side-text">
            <span className="side-title">Per side</span>
            <span className="side-sub">The weight is for each hand, or each end of the bar.</span>
          </span>
        </label>

        <div className="preview">
          <span className="label">Shows in the workout as</span>
          <span className="preview-dose">
            {kg(num(sets))} × {kg(num(reps))}{w > 0 ? ' @' : ' ·'}{' '}
            <span className="accent">{w > 0 ? `${kg(w)} kg${perSide ? ' per side' : ''}` : 'bodyweight'}</span>
          </span>
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        {!isNew && (
          <button
            type="button"
            className="danger-link"
            onClick={async () => {
              if (confirm('Remove this exercise from the workout?')) {
                await removeEntry(workoutId, existing!.id)
                navigate(`/workouts/${workoutId}`, { replace: true })
              }
            }}
          >
            Remove from workout
          </button>
        )}
      </main>
      <div className="dock">
        <button type="button" className="btn-primary" onClick={save}>{isNew ? 'Add to workout' : 'Save changes'}</button>
      </div>
    </>
  )
}

export function ExerciseEditScreen() {
  const { workoutId = '', entryId } = useParams()
  const isNew = !entryId
  const location = useLocation()
  const catalog = useCatalog()
  const workout = useLiveQuery(() => getWorkout(workoutId).then((w) => w ?? null), [workoutId])
  const existing = workout?.entries.find((e) => e.id === entryId)
  const [picked, setPicked] = useState<string | null>(null)
  const [picking, setPicking] = useState(isNew)

  const from = (location.state as { from?: string } | null)?.from === 'edit'
    ? `/workouts/${workoutId}/edit`
    : `/workouts/${workoutId}`

  if (workout === undefined || !catalog) return <main className="page" />
  if (workout === null || (!isNew && !existing)) {
    return (
      <main className="page">
        <header className="bar"><BackLink to="/workouts" /></header>
        <p className="empty">This exercise does not exist.</p>
      </main>
    )
  }

  const exerciseId = picked ?? existing?.exerciseId ?? null
  const exercise = catalog.find((e) => e.id === exerciseId)

  if (picking || !exercise) {
    const back = exercise
      ? <button type="button" className="icon-btn" aria-label="Back" onClick={() => setPicking(false)}><Icon name="back" /></button>
      : <BackLink to={isNew ? from : `/workouts/${workoutId}/exercises/${entryId}`} />
    return <Picker catalog={catalog} back={back} onPick={(e) => { setPicked(e.id); setPicking(false) }} />
  }

  return (
    <Form
      key={exercise.id}
      exercise={exercise}
      existing={existing}
      workoutId={workoutId}
      isNew={isNew}
      from={from}
      onChange={() => setPicking(true)}
    />
  )
}
