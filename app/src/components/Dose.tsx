import type { ExerciseEntry } from '../db/types'
import { isBodyweight, kg } from './format'

/** "4 × 8 @ 80 kg [per side]" — the loudest thing in a workout row. */
export function Dose({ entry }: { entry: Pick<ExerciseEntry, 'sets' | 'reps' | 'weightKg' | 'perSide'> }) {
  return (
    <span className="dose">
      <span className="dose-big">
        {entry.sets} × {entry.reps}
      </span>
      {isBodyweight(entry) ? (
        <span className="badge">bodyweight</span>
      ) : (
        <>
          <span className="dose-at">@</span>
          <span className="dose-kg">{kg(entry.weightKg)} kg</span>
          {entry.perSide && <span className="badge">per side</span>}
        </>
      )}
    </span>
  )
}
