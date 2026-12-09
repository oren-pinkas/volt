import { db } from './db'
import type { ImportWorkout } from '../importer/payload'
import type { EntryInput, ExerciseEntry, Workout } from './types'

/** crypto.randomUUID only exists in secure contexts; a phone on LAN http would lack it. */
export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

const normalise = (entries: ExerciseEntry[]): ExerciseEntry[] =>
  entries.map((e, i) => ({ ...e, position: i }))

async function mutate(id: string, fn: (w: Workout) => void): Promise<Workout> {
  return db.transaction('rw', db.workouts, async () => {
    const w = await db.workouts.get(id)
    if (!w) throw new Error(`Workout not found: ${id}`)
    fn(w)
    w.entries = normalise(w.entries)
    w.updatedAt = Date.now()
    await db.workouts.put(w)
    return w
  })
}

export async function createWorkout(name: string): Promise<Workout> {
  const now = Date.now()
  const w: Workout = { id: uid(), name: name.trim() || 'Untitled workout', entries: [], createdAt: now, updatedAt: now }
  await db.workouts.add(w)
  return w
}

/**
 * Adds imported workouts, all in one transaction. Only ever adds: existing workouts are never
 * edited or removed, and a workout whose name already exists is added too. They are placed after
 * the newest existing workout, in imported order.
 */
export async function importWorkouts(items: ImportWorkout[]): Promise<Workout[]> {
  return db.transaction('rw', db.workouts, async () => {
    // Start after the newest existing workout, so imports always land at the end of the list.
    const newest = await db.workouts.orderBy('createdAt').last()
    const start = Math.max(Date.now(), (newest?.createdAt ?? 0) + 1)
    const created: Workout[] = items.map((item, i) => ({
      id: uid(),
      name: item.name,
      entries: item.entries.map((e, position) => ({ ...e, id: uid(), position })),
      createdAt: start + i,
      updatedAt: start + i,
    }))
    await db.workouts.bulkAdd(created)
    return created
  })
}

export async function getWorkout(id: string): Promise<Workout | undefined> {
  const w = await db.workouts.get(id)
  if (w) w.entries.sort((a, b) => a.position - b.position)
  return w
}

/** List order = creation order, so the list never reshuffles when a workout is edited. */
export async function listWorkouts(): Promise<Workout[]> {
  return db.workouts.orderBy('createdAt').toArray()
}

/** Records that the workout was opened. Deliberately leaves updatedAt alone. */
export async function markOpened(id: string): Promise<void> {
  await db.workouts.update(id, { lastOpenedAt: Date.now() })
}

export async function renameWorkout(id: string, name: string): Promise<Workout> {
  return mutate(id, (w) => {
    w.name = name.trim() || w.name
  })
}

export async function deleteWorkout(id: string): Promise<void> {
  await db.workouts.delete(id)
}

/** Appends the entry at the end of the workout. */
export async function addEntry(workoutId: string, input: EntryInput): Promise<ExerciseEntry> {
  const entry: ExerciseEntry = { ...input, id: uid(), position: 0 }
  await mutate(workoutId, (w) => {
    entry.position = w.entries.length
    w.entries.push(entry)
  })
  return entry
}

export async function updateEntry(
  workoutId: string,
  entryId: string,
  patch: Partial<EntryInput>,
): Promise<void> {
  await mutate(workoutId, (w) => {
    const e = w.entries.find((x) => x.id === entryId)
    if (!e) throw new Error(`Entry not found: ${entryId}`)
    Object.assign(e, patch)
  })
}

export async function removeEntry(workoutId: string, entryId: string): Promise<void> {
  await mutate(workoutId, (w) => {
    w.entries = w.entries.filter((x) => x.id !== entryId)
  })
}

/**
 * Persists a new order. `orderedIds` must contain exactly the workout's entry ids;
 * anything else is rejected so a stale UI can never drop or duplicate entries.
 */
export async function reorderEntries(workoutId: string, orderedIds: string[]): Promise<void> {
  await mutate(workoutId, (w) => {
    const byId = new Map(w.entries.map((e) => [e.id, e]))
    if (new Set(orderedIds).size !== byId.size || orderedIds.length !== byId.size || !orderedIds.every((id) => byId.has(id))) {
      throw new Error('reorderEntries: ids do not match the workout entries')
    }
    w.entries = orderedIds.map((id) => byId.get(id)!)
  })
}
