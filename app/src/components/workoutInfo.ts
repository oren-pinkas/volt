import type { CatalogExercise } from '../catalog/catalog'
import { muscleLabels } from '../catalog/muscles'
import type { Workout } from '../db/types'

/** Primary muscles a workout trains, as short labels, in order of first appearance. */
export function workoutMuscles(w: Workout, byId: Map<string, CatalogExercise>): string[] {
  return muscleLabels(w.entries.flatMap((e) => byId.get(e.exerciseId)?.primaryMuscles ?? []))
}
