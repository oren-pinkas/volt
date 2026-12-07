import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { createWorkout, getWorkout, removeEntry, renameWorkout, reorderEntries } from '../db/repo'
import type { ExerciseEntry } from '../db/types'
import { useCatalog, type CatalogExercise } from '../catalog/catalog'
import { TopBar } from '../components/TopBar'
import { summary } from '../components/format'

function SortableRow(props: {
  entry: ExerciseEntry
  exercise: CatalogExercise | undefined
  workoutId: string
  onRemove: () => void
}) {
  const { entry, exercise, workoutId, onRemove } = props
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: entry.id })
  return (
    <li
      ref={setNodeRef}
      className={`sortable${isDragging ? ' dragging' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button className="handle" aria-label={`Reorder ${exercise?.name ?? 'exercise'}`} {...attributes} {...listeners}>
        ⠿
      </button>
      <Link className="grow" to={`/workouts/${workoutId}/exercises/${entry.id}/edit`} style={{ textDecoration: 'none' }}>
        <strong>{exercise?.name ?? entry.exerciseId}</strong>
        <div className="muted">{summary(entry)}</div>
      </Link>
      <button className="btn small danger" onClick={onRemove} aria-label={`Remove ${exercise?.name ?? 'exercise'}`}>
        ✕
      </button>
    </li>
  )
}

export function WorkoutEditScreen() {
  const { workoutId } = useParams()
  const isNew = !workoutId
  const navigate = useNavigate()
  const catalog = useCatalog()
  const workout = useLiveQuery(
    () => (workoutId ? getWorkout(workoutId).then((w) => w ?? null) : Promise.resolve(null)),
    [workoutId],
  )
  const [name, setName] = useState('')
  const [order, setOrder] = useState<string[]>([])

  // Seed the name once the workout loads.
  useEffect(() => {
    if (workout) setName(workout.name)
  }, [workout?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Local order follows the DB (the DB is the source of truth; drag updates both).
  useEffect(() => {
    if (workout) setOrder(workout.entries.map((e) => e.id))
  }, [workout])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  if (!isNew && workout === undefined) return <TopBar title="…" back="/workouts" />
  if (!isNew && workout === null) {
    return (
      <>
        <TopBar title="Not found" back="/workouts" />
        <main className="page"><div className="empty">This workout does not exist.</div></main>
      </>
    )
  }

  const byId = new Map(catalog?.map((e) => [e.id, e]))
  const entryById = new Map(workout?.entries.map((e) => [e.id, e]))

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!workout || !over || active.id === over.id) return
    const next = arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id)))
    setOrder(next) // optimistic; the live query confirms from IndexedDB
    await reorderEntries(workout.id, next)
  }

  async function save() {
    if (isNew) {
      const w = await createWorkout(name)
      navigate(`/workouts/${w.id}/edit`, { replace: true })
    } else if (workout) {
      await renameWorkout(workout.id, name)
      navigate(`/workouts/${workout.id}`)
    }
  }

  return (
    <>
      <TopBar title={isNew ? 'New workout' : 'Edit workout'} back={isNew ? '/workouts' : `/workouts/${workoutId}`} />
      <main className="page">
        <label className="field">
          Name
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Push day"
            autoFocus={isNew}
          />
        </label>

        {isNew ? (
          <p className="muted">Name it and save, then add exercises.</p>
        ) : (
          <>
            <h2>Exercises</h2>
            {order.length === 0 && <div className="empty">No exercises yet.</div>}
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={order} strategy={verticalListSortingStrategy}>
                <ul className="list">
                  {order.map((id) => {
                    const entry = entryById.get(id)
                    if (!entry) return null
                    return (
                      <SortableRow
                        key={id}
                        entry={entry}
                        exercise={byId.get(entry.exerciseId)}
                        workoutId={workout!.id}
                        onRemove={() => removeEntry(workout!.id, id)}
                      />
                    )
                  })}
                </ul>
              </SortableContext>
            </DndContext>
            <Link className="btn" to={`/workouts/${workoutId}/exercises/new`}>+ Add exercise</Link>
            <p className="muted">Drag ⠿ to reorder — the order saves as you drop.</p>
          </>
        )}

        <button className="btn primary" onClick={save} disabled={isNew && !name.trim()}>
          {isNew ? 'Create workout' : 'Save'}
        </button>
      </main>
    </>
  )
}
