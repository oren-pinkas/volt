import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useLocation, useNavigate } from 'react-router-dom'
import { importWorkouts, listWorkouts } from '../db/repo'
import { useCatalog } from '../catalog/catalog'
import { findUnknownExercises, parseImport, type ImportWorkout } from '../importer/payload'
import { BackLink } from '../components/Layout'
import { Dose } from '../components/Dose'
import { plural } from '../components/format'

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * Import workouts from a link or pasted code. The code arrives in the URL fragment, is read once
 * and then cleared from the address bar. Nothing is written until Save, and import only adds.
 */
export function ImportScreen() {
  const location = useLocation()
  const navigate = useNavigate()
  // Holds what the link carried: the fragment is cleared from the address bar right after reading.
  const [linked, setLinked] = useState(() => location.hash)
  const [pasted, setPasted] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const catalog = useCatalog()
  const existing = useLiveQuery(() => listWorkouts(), [])

  // Read the fragment, then clear it so a reload does not offer the same import again.
  // Also covers a link opened while this screen is already showing.
  useEffect(() => {
    if (!location.hash) return
    setLinked(location.hash)
    setPasted('')
    navigate({ pathname: location.pathname, search: '' }, { replace: true })
  }, [location.hash, location.pathname, navigate])

  const input = pasted.trim() ? pasted : linked
  const parsed = useMemo(() => (input.trim() ? parseImport(input) : null), [input])
  const names = useMemo(() => new Map(catalog?.map((e) => [e.id, e.name])), [catalog])

  const items = useMemo(() => {
    if (!parsed?.ok || !catalog) return null
    const unknown = findUnknownExercises(parsed.value, new Set(names.keys()))
    return parsed.value.workouts.map((w, wi) => ({
      workout: w,
      unknownIds: new Set(unknown.filter((u) => u.workoutIndex === wi).map((u) => u.exerciseId)),
    }))
  }, [parsed, catalog, names])

  const importable = items?.filter((i) => i.unknownIds.size === 0).map((i) => i.workout) ?? []

  async function save(list: ImportWorkout[]) {
    if (saving || list.length === 0) return
    setSaving(true)
    setSaveError(null)
    try {
      await importWorkouts(list)
      navigate('/workouts', { replace: true })
    } catch {
      setSaving(false)
      setSaveError('Could not save the workouts. Nothing was imported.')
    }
  }

  return (
    <>
      <div className="glow glow-right" aria-hidden="true" />
      <main className="page page-detail page-form-sticky">
        <header className="bar">
          <BackLink to="/workouts" label="Back to workouts" />
        </header>

        <div className="title-block">
          <h1 className="screen-title">Import workouts</h1>
          <p className="hero-meta">Open an import link, or paste a link or code below. Nothing is saved until you tap Save.</p>
        </div>

        <div className="field">
          <label className="label" htmlFor="import-code">Link or code</label>
          <textarea
            id="import-code"
            className="paste"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder={linked ? 'Opened from a link. Paste here to import something else.' : 'Paste the link or code here'}
            rows={3}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
          />
        </div>

        {parsed && !parsed.ok && (
          <p className="error" role="alert">{parsed.error}</p>
        )}

        {items && (
          <section className="import-list" aria-label="Preview">
            <h2 className="label">Preview · {plural(items.length, 'workout')}</h2>
            {items.map(({ workout, unknownIds }, i) => {
              const exists = existing?.some((w) => sameName(w.name, workout.name))
              const blocked = unknownIds.size > 0
              return (
                <article key={i} className={`import-card${blocked ? ' import-card-blocked' : ''}`}>
                  <h3 className="card-title" dir="auto">{workout.name}</h3>
                  <p className="wcard-meta">
                    {plural(workout.entries.length, 'exercise')} · {plural(workout.entries.reduce((n, e) => n + e.sets, 0), 'set')}
                  </p>
                  {exists && !blocked && (
                    <p className="hint">A workout with this name already exists. This one is added as well.</p>
                  )}
                  {blocked && <p className="error">This workout cannot be imported. Fix the exercises marked below.</p>}
                  {workout.entries.length === 0 ? (
                    <p className="hint">No exercises.</p>
                  ) : (
                    <ol className="rows">
                      {workout.entries.map((e, ei) => {
                        const name = names.get(e.exerciseId)
                        return (
                          <li key={ei} className="row">
                            <span className="idx">{ei + 1}</span>
                            <span className="row-text">
                              {name ? (
                                <span className="row-name">{name}</span>
                              ) : (
                                <span className="error">Unknown exercise: {e.exerciseId}</span>
                              )}
                              <Dose entry={e} />
                            </span>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </article>
              )
            })}
          </section>
        )}
        {saveError && <p className="error" role="alert">{saveError}</p>}
      </main>

      <div className="dock">
        <button type="button" className="btn-primary" onClick={() => save(importable)} disabled={saving || importable.length === 0}>
          {importable.length === 0 ? 'Save' : `Save ${plural(importable.length, 'workout')}`}
        </button>
      </div>
    </>
  )
}
