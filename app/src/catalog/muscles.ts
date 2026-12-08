/** The catalog has 17 fine-grained muscles; the UI filters by 6 groups (design/ux-notes.md). */
export const GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'] as const
export type Group = (typeof GROUPS)[number]

const GROUP_OF: Record<string, Group> = {
  chest: 'Chest',
  lats: 'Back',
  'middle back': 'Back',
  'lower back': 'Back',
  traps: 'Back',
  shoulders: 'Shoulders',
  neck: 'Shoulders',
  biceps: 'Arms',
  triceps: 'Arms',
  forearms: 'Arms',
  quadriceps: 'Legs',
  hamstrings: 'Legs',
  glutes: 'Legs',
  calves: 'Legs',
  adductors: 'Legs',
  abductors: 'Legs',
  abdominals: 'Core',
}

const MONO: Record<Group, string> = { Chest: 'CH', Back: 'BK', Shoulders: 'SH', Arms: 'AR', Legs: 'LG', Core: 'CO' }

export const groupOf = (muscle: string): Group | undefined => GROUP_OF[muscle]
export const monoOf = (primaryMuscles: string[]): string => {
  const g = primaryMuscles[0] ? groupOf(primaryMuscles[0]) : undefined
  return g ? MONO[g] : '··'
}

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase())

/** Short display name for a muscle; back and core collapse into their group name. */
export function muscleLabel(muscle: string): string {
  if (muscle === 'quadriceps') return 'Quads'
  if (muscle === 'abdominals') return 'Core'
  if (groupOf(muscle) === 'Back') return 'Back'
  return titleCase(muscle)
}

/** Unique labels for a list of muscles, in order of first appearance. */
export const muscleLabels = (muscles: string[]): string[] => [...new Set(muscles.map(muscleLabel))]
