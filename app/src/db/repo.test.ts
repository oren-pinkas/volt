import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import {
  addEntry,
  createWorkout,
  deleteWorkout,
  getWorkout,
  importWorkouts,
  listWorkouts,
  markOpened,
  removeEntry,
  renameWorkout,
  reorderEntries,
  updateEntry,
} from './repo'
import type { EntryInput } from './types'

const entry = (exerciseId: string, over: Partial<EntryInput> = {}): EntryInput => ({
  exerciseId,
  sets: 3,
  reps: 10,
  weightKg: 20,
  perSide: false,
  ...over,
})

beforeEach(async () => {
  await db.workouts.clear()
})

describe('workouts', () => {
  it('creates a workout with a trimmed name and no entries', async () => {
    const w = await createWorkout('  Push day ')
    const loaded = await getWorkout(w.id)
    expect(loaded?.name).toBe('Push day')
    expect(loaded?.entries).toEqual([])
  })

  it('falls back to a default name when blank', async () => {
    const w = await createWorkout('   ')
    expect((await getWorkout(w.id))?.name).toBe('Untitled workout')
  })

  it('lists workouts in creation order, unaffected by edits', async () => {
    const a = await createWorkout('A')
    await new Promise((r) => setTimeout(r, 5))
    const b = await createWorkout('B')
    expect((await listWorkouts()).map((w) => w.id)).toEqual([a.id, b.id])
    await new Promise((r) => setTimeout(r, 5))
    await renameWorkout(a.id, 'A2')
    expect((await listWorkouts()).map((w) => w.name)).toEqual(['A2', 'B'])
  })

  it('markOpened stores lastOpenedAt without touching updatedAt', async () => {
    const a = await createWorkout('A')
    await new Promise((r) => setTimeout(r, 5))
    await markOpened(a.id)
    const got = await getWorkout(a.id)
    expect(got?.lastOpenedAt).toBeGreaterThan(a.createdAt)
    expect(got?.updatedAt).toBe(a.updatedAt)
  })

  it('renames and deletes', async () => {
    const w = await createWorkout('Legs')
    await renameWorkout(w.id, 'Leg day')
    expect((await getWorkout(w.id))?.name).toBe('Leg day')
    await deleteWorkout(w.id)
    expect(await getWorkout(w.id)).toBeUndefined()
    expect(await listWorkouts()).toEqual([])
  })
})

describe('entries', () => {
  it('appends entries with sequential positions and all fields', async () => {
    const w = await createWorkout('Push')
    await addEntry(w.id, entry('Bench_Press', { weightKg: 60, perSide: false }))
    await addEntry(w.id, entry('Dumbbell_Flyes', { sets: 4, reps: 12, weightKg: 12.5, perSide: true }))
    const loaded = (await getWorkout(w.id))!
    expect(loaded.entries.map((e) => [e.exerciseId, e.position])).toEqual([
      ['Bench_Press', 0],
      ['Dumbbell_Flyes', 1],
    ])
    expect(loaded.entries[1]).toMatchObject({ sets: 4, reps: 12, weightKg: 12.5, perSide: true })
  })

  it('edits an entry in place', async () => {
    const w = await createWorkout('Push')
    const e = await addEntry(w.id, entry('Bench_Press'))
    await updateEntry(w.id, e.id, { sets: 5, weightKg: 70, perSide: true })
    const [loaded] = (await getWorkout(w.id))!.entries
    expect(loaded).toMatchObject({ id: e.id, sets: 5, reps: 10, weightKg: 70, perSide: true, position: 0 })
  })

  it('removes an entry and closes the gap in positions', async () => {
    const w = await createWorkout('Push')
    const a = await addEntry(w.id, entry('A'))
    const b = await addEntry(w.id, entry('B'))
    const c = await addEntry(w.id, entry('C'))
    await removeEntry(w.id, b.id)
    const loaded = (await getWorkout(w.id))!
    expect(loaded.entries.map((e) => [e.id, e.position])).toEqual([
      [a.id, 0],
      [c.id, 1],
    ])
  })

  it('persists a reorder across a fresh read', async () => {
    const w = await createWorkout('Push')
    const a = await addEntry(w.id, entry('A'))
    const b = await addEntry(w.id, entry('B'))
    const c = await addEntry(w.id, entry('C'))
    await reorderEntries(w.id, [c.id, a.id, b.id])
    db.close()
    await db.open() // simulate a reload: nothing cached, read straight from IndexedDB
    const loaded = (await getWorkout(w.id))!
    expect(loaded.entries.map((e) => e.exerciseId)).toEqual(['C', 'A', 'B'])
    expect(loaded.entries.map((e) => e.position)).toEqual([0, 1, 2])
  })

  it('appends after a reorder at the end', async () => {
    const w = await createWorkout('Push')
    const a = await addEntry(w.id, entry('A'))
    const b = await addEntry(w.id, entry('B'))
    await reorderEntries(w.id, [b.id, a.id])
    await addEntry(w.id, entry('C'))
    expect((await getWorkout(w.id))!.entries.map((e) => e.exerciseId)).toEqual(['B', 'A', 'C'])
  })

  it('rejects a reorder that drops, adds or duplicates ids', async () => {
    const w = await createWorkout('Push')
    const a = await addEntry(w.id, entry('A'))
    const b = await addEntry(w.id, entry('B'))
    await expect(reorderEntries(w.id, [a.id])).rejects.toThrow()
    await expect(reorderEntries(w.id, [a.id, a.id])).rejects.toThrow()
    await expect(reorderEntries(w.id, [a.id, 'nope'])).rejects.toThrow()
    expect((await getWorkout(w.id))!.entries.map((e) => e.id)).toEqual([a.id, b.id])
  })

  it('throws for an unknown workout', async () => {
    await expect(addEntry('missing', entry('A'))).rejects.toThrow()
  })
})

describe('importWorkouts', () => {
  const imported = [
    {
      name: 'יום חזה',
      entries: [
        { exerciseId: 'c', sets: 3, reps: 10, weightKg: 0, perSide: false },
        { exerciseId: 'a', sets: 4, reps: 8, weightKg: 80, perSide: false },
        { exerciseId: 'b', sets: 3, reps: 12, weightKg: 12.5, perSide: true },
      ],
    },
    { name: 'Legs', entries: [] },
  ]

  it('adds the workouts and keeps the order of their entries', async () => {
    const created = await importWorkouts(imported)
    expect(created).toHaveLength(2)
    const w = await getWorkout(created[0].id)
    expect(w?.name).toBe('יום חזה')
    expect(w?.entries.map((e) => e.exerciseId)).toEqual(['c', 'a', 'b'])
    expect(w?.entries.map((e) => e.position)).toEqual([0, 1, 2])
    expect(w?.entries[2]).toMatchObject({ weightKg: 12.5, perSide: true })
  })

  it('leaves existing workouts untouched, even one with the same name', async () => {
    const mine = await createWorkout('Legs')
    await addEntry(mine.id, entry('x'))
    await markOpened(mine.id)
    const before = await getWorkout(mine.id)

    await importWorkouts(imported)

    expect(await getWorkout(mine.id)).toEqual(before)
    const all = await listWorkouts()
    expect(all).toHaveLength(3)
    expect(all.filter((w) => w.name === 'Legs')).toHaveLength(2)
  })

  it('lists imported workouts after existing ones, in imported order', async () => {
    const mine = await createWorkout('Mine')
    await importWorkouts(imported)
    expect((await listWorkouts()).map((w) => w.name)).toEqual([mine.name, 'יום חזה', 'Legs'])
  })

  it('gives every imported workout and entry a fresh id', async () => {
    const first = await importWorkouts(imported)
    const second = await importWorkouts(imported)
    const ids = [...first, ...second].flatMap((w) => [w.id, ...w.entries.map((e) => e.id)])
    expect(new Set(ids).size).toBe(ids.length)
  })
})
