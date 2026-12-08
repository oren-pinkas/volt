import type { ExerciseEntry } from '../db/types'

export const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase())

/** Weight 0 means bodyweight. */
export const isBodyweight = (e: Pick<ExerciseEntry, 'weightKg'>) => !e.weightKg

export const kg = (n: number) => String(Math.round(n * 10) / 10)

export const totalSets = (entries: ExerciseEntry[]) => entries.reduce((n, e) => n + e.sets, 0)

/** Plain-text dose, e.g. "4 × 8 @ 80 kg" or "3 × 10 · bodyweight". */
export function summary(e: ExerciseEntry): string {
  const base = `${e.sets} × ${e.reps}`
  if (isBodyweight(e)) return `${base} · bodyweight`
  return `${base} @ ${kg(e.weightKg)} kg${e.perSide ? ' per side' : ''}`
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
