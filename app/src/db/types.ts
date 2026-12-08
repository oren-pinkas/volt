export interface ExerciseEntry {
  id: string
  /** id of the exercise in the bundled catalog (free-exercise-db) */
  exerciseId: string
  sets: number
  reps: number
  weightKg: number
  /** true when the weight is per side (e.g. each dumbbell / each end of the bar) */
  perSide: boolean
  /** 0-based order inside the workout; always normalised to 0..n-1 */
  position: number
}

export interface Workout {
  id: string
  name: string
  /** ordered by position */
  entries: ExerciseEntry[]
  createdAt: number
  updatedAt: number
  /** set when the workout screen is opened; drives Home's "Up next" */
  lastOpenedAt?: number
}

export type EntryInput = Omit<ExerciseEntry, 'id' | 'position'>
