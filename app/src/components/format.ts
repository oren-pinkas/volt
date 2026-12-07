import type { ExerciseEntry } from '../db/types'

export const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase())

export function weightLabel(e: Pick<ExerciseEntry, 'weightKg' | 'perSide'>): string {
  if (!e.weightKg) return 'bodyweight'
  return `${e.weightKg} kg${e.perSide ? ' / side' : ''}`
}

export const summary = (e: ExerciseEntry) => `${e.sets} × ${e.reps} @ ${weightLabel(e)}`
