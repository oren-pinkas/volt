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
import { createWorkout, deleteWorkout, getWorkout, removeEntry, renameWorkout, reorderEntries } from '../db/repo'
import type { ExerciseEntry } from '../db/types'
import { useCatalogMap, type CatalogExercise } from '../catalog/catalog'
import { BackLink } from '../components/Layout'
import { GripIcon, Icon } from '../components/Icon'
import { summary } from '../components/format'

function SortableRow(props: {
  entry: ExerciseEntry
  exercise: CatalogExercise | undefined
  workoutId: string
  onGrab: () => void
  onRemove: () => void
}) {
  const { entry, exercise, workoutId, onGrab, onRemove } = props
  const name = exercise?.name ?? entry.exerciseId
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: entry.id })
  return (
    <li
      ref={setNodeRef}
      className={`sortable${isDragging ? ' dragging' : ''}`}
      style={{ transform: transform ? `${CSS.Transform.toString(transform)}${isDragging ? ' scale(1.02)' : ''}` : undefined, transition }}
    >
      <button
        type="button"
        className="handle"
        aria-label={`Drag ${name} to reorder`}
        {...attributes}
        {...listeners}
        onPointerDown={(e) => {
          onGrab()
          listeners?.onPointerDown?.(e)
        }}
      >
        <GripIcon />
      </button>
      <Link className="sortable-text" to={`/workouts/${workoutId}/exercises/${entry.id}/edit`}>
        <span className="sortable-name">{name}</span>
        <span className="sortable-dose">{summary(entry)}</span>
      </Link>
      <button type="button" className="remove" onClick={onRemove} aria-label={`Remove ${name}`}>
        <Icon name="close" size={18} />
      </button>
    </li>
  )
}

export function WorkoutEditScreen() {
  const { workoutId } = useParams()
  const isNew = !workoutId
  const navigate = useNavigate()
  const byId = useCatalogMap()
  const workout = useLiveQuery(
    () => (workoutId ? getWorkout(workoutId).then((w) => w ?? null) : Promise.resolve(null)),
    [workoutId],
  )
  const [name, setName] = useState('')
  const [order, setOrder] = useState<string[]>([])
  const [saved, setSaved] = useState(false) // "Order saved" confirmation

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

  const cancelTo = isNew ? '/workouts' : `/workouts/${workoutId}`

  if (!isNew && workout === undefined) return <main className="page" />
  if (!isNew && workout === null) {
    return (
      <main className="page">
        <header className="bar">
          <BackLink to="/workouts" />
        </header>
        <p className="empty">This workout does not exist.</p>
      </main>
    )
  }

  const entryById = new Map(workout?.entries.map((e) => [e.id, e]))

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!workout || !over || active.id === over.id) return
    const next = arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id)))
    setOrder(next) // optimistic; the live query confirms from IndexedDB
    await reorderEntries(workout.id, next)
    setSaved(true)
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
    <main className="page page-form">
      <header className="form-bar">
        <Link className="text-link" to={cancelTo}>Cancel</Link>
        <h1 className="nav-title">{isNew ? 'New workout' : 'Edit workout'}</h1>
        <button type="button" className="btn-save" onClick={save} disabled={!name.trim()}>
          {isNew ? 'Create' : 'Save'}
        </button>
      </header>

      <div className="field">
        <label className="label" htmlFor="wname">Workout name</label>
        <input
          id="wname"
          className="input-title"
          dir="auto"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Push Day A"
          autoComplete="off"
          autoFocus={isNew}
        />
      </div>

      {isNew ? (
        <p className="hint">Name it and create it, then add exercises.</p>
      ) : (
        <section className="reorder">
          <div className="reorder-head">
            <h2 className="label">Exercises · {order.length}</h2>
            {saved ? (
              <span className="saved" role="status">
                <Icon name="check" size={14} stroke={3} />
                <span>Order saved</span>
              </span>
            ) : (
              order.length > 1 && <span className="hint-inline">Drag the handle to reorder</span>
            )}
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={() => setSaved(false)} onDragEnd={onDragEnd}>
            <SortableContext items={order} strategy={verticalListSortingStrategy}>
              <ol className="sortables">
                {order.map((id) => {
                  const entry = entryById.get(id)
                  if (!entry) return null
                  return (
                    <SortableRow
                      key={id}
                      entry={entry}
                      exercise={byId.get(entry.exerciseId)}
                      workoutId={workout!.id}
                      onGrab={() => setSaved(false)}
                      onRemove={() => {
                        setSaved(false)
                        void removeEntry(workout!.id, id)
                      }}
                    />
                  )
                })}
              </ol>
            </SortableContext>
          </DndContext>
          <Link className="dashed" to={`/workouts/${workoutId}/exercises/new`} state={{ from: 'edit' }}>
            <Icon name="plus" stroke={2.6} />
            <span>Add exercise</span>
          </Link>
        </section>
      )}

      {!isNew && workout && (
        <button
          type="button"
          className="danger-link"
          onClick={async () => {
            if (confirm(`Delete "${workout.name}"?`)) {
              await deleteWorkout(workout.id)
              navigate('/workouts', { replace: true })
            }
          }}
        >
          Delete workout
        </button>
      )}
    </main>
  )
}
