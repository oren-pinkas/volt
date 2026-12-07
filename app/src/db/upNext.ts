import type { Workout } from './types'

/** The workout opened most recently, or undefined if none was ever opened. */
export function lastOpened(workouts: Workout[]): Workout | undefined {
  let best: Workout | undefined
  for (const w of workouts) {
    if (w.lastOpenedAt && (!best || w.lastOpenedAt > best.lastOpenedAt!)) best = w
  }
  return best
}

/**
 * "Up next" = the workout after the last opened one, in list order, wrapping to the first.
 * Nothing opened yet: the first workout. `workouts` must already be in list order.
 */
export function upNext(workouts: Workout[]): Workout | undefined {
  if (workouts.length === 0) return undefined
  const last = lastOpened(workouts)
  if (!last) return workouts[0]
  const i = workouts.findIndex((w) => w.id === last.id)
  return workouts[(i + 1) % workouts.length]
}
