import { describe, expect, it } from 'vitest'
import {
  LIMITS,
  decodeCode,
  encodePayload,
  extractCode,
  findUnknownExercises,
  parseImport,
  validatePayload,
  type ImportPayload,
} from './payload'

const entry = (over: Record<string, unknown> = {}) => ({
  exerciseId: 'Barbell_Bench_Press_-_Medium_Grip',
  sets: 4,
  reps: 8,
  weightKg: 80,
  perSide: false,
  ...over,
})
const workout = (over: Record<string, unknown> = {}) => ({ name: 'Push', entries: [entry()], ...over })
const payload = (over: Record<string, unknown> = {}) => ({ v: 1, workouts: [workout()], ...over })

const hebrew: ImportPayload = {
  v: 1,
  workouts: [
    {
      name: 'יום חזה וכתפיים',
      entries: [
        { exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', sets: 4, reps: 8, weightKg: 80, perSide: false },
        { exerciseId: 'Dumbbell_Flyes', sets: 3, reps: 12, weightKg: 12.5, perSide: true },
        { exerciseId: 'Pushups', sets: 3, reps: 15, weightKg: 0, perSide: false },
      ],
    },
    { name: 'Legs', entries: [] },
  ],
}

describe('encode / decode', () => {
  it('round-trips, including Hebrew names, and keeps entry order', () => {
    const code = encodePayload(hebrew)
    const parsed = parseImport(code)
    expect(parsed.ok && parsed.value).toEqual(hebrew)
    expect(parsed.ok && parsed.value.workouts[0].entries.map((e) => e.exerciseId)).toEqual([
      'Barbell_Bench_Press_-_Medium_Grip',
      'Dumbbell_Flyes',
      'Pushups',
    ])
  })

  it('produces only URL-safe characters', () => {
    expect(encodePayload(hebrew)).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('accepts the full link or the bare code', () => {
    const code = encodePayload(hebrew)
    expect(extractCode(`https://oren-pinkas.github.io/volt/import#${code}`)).toBe(code)
    expect(extractCode(code)).toBe(code)
    expect(parseImport(`https://oren-pinkas.github.io/volt/import#${code}`).ok).toBe(true)
  })

  it('ignores whitespace and line breaks inside a pasted code', () => {
    const code = encodePayload(hebrew)
    const wrapped = `  ${code.slice(0, 20)}\n${code.slice(20, 50)} \n${code.slice(50)}\n`
    expect(parseImport(wrapped).ok).toBe(true)
  })

  it('rejects empty, garbage and non-UTF-8 input without throwing', () => {
    expect(decodeCode('').ok).toBe(false)
    expect(parseImport('').ok).toBe(false)
    expect(parseImport('not a code!!').ok).toBe(false)
    expect(parseImport('abc').ok).toBe(false)
    expect(parseImport('https://example.com/volt/import#').ok).toBe(false)
    expect(parseImport('_w').ok).toBe(false) // valid base64url, bytes 0xFF: not UTF-8
    // valid base64 of text that is not JSON
    expect(parseImport(btoa('hello world')).ok).toBe(false)
  })

  it('rejects a code over the length cap before decoding', () => {
    const r = decodeCode('A'.repeat(LIMITS.maxCodeLength + 1))
    expect(r.ok).toBe(false)
  })
})

describe('validatePayload', () => {
  const rejects = (raw: unknown, message?: RegExp) => {
    const r = validatePayload(raw)
    expect(r.ok).toBe(false)
    if (message && !r.ok) expect(r.error).toMatch(message)
  }

  it('accepts a valid payload', () => {
    expect(validatePayload(payload()).ok).toBe(true)
  })

  it('rejects unknown or missing versions', () => {
    rejects(payload({ v: 2 }), /version/)
    rejects(payload({ v: '1' }), /version/)
    rejects({ workouts: [workout()] })
  })

  it('rejects non-objects and unexpected top-level keys', () => {
    for (const raw of [null, 5, 'x', [], undefined]) rejects(raw)
    rejects(payload({ extra: true }))
    rejects({ v: 1, workouts: 'nope' })
  })

  it('rejects empty and oversized workout lists', () => {
    rejects(payload({ workouts: [] }), /no workouts/)
    rejects(payload({ workouts: Array.from({ length: LIMITS.maxWorkouts + 1 }, () => workout()) }), /At most/)
    expect(validatePayload(payload({ workouts: Array.from({ length: LIMITS.maxWorkouts }, () => workout()) })).ok).toBe(true)
  })

  it('checks workout names', () => {
    rejects(payload({ workouts: [workout({ name: '' })] }), /name/)
    rejects(payload({ workouts: [workout({ name: '   ' })] }), /name/)
    rejects(payload({ workouts: [workout({ name: 5 })] }), /name/)
    rejects(payload({ workouts: [workout({ name: 'x'.repeat(LIMITS.maxNameLength + 1) })] }), /name/)
    rejects(payload({ workouts: [workout({ name: 'bad\u0000name' })] }), /not allowed/)
    rejects(payload({ workouts: [workout({ name: 'abc‮def' })] }), /not allowed/)
    expect(validatePayload(payload({ workouts: [workout({ name: 'x'.repeat(LIMITS.maxNameLength) })] })).ok).toBe(true)
  })

  it('trims names', () => {
    const r = validatePayload(payload({ workouts: [workout({ name: '  יום רגליים  ' })] }))
    expect(r.ok && r.value.workouts[0].name).toBe('יום רגליים')
  })

  it('rejects unknown keys on workouts and entries', () => {
    rejects(payload({ workouts: [workout({ id: 'x' })] }))
    rejects(payload({ workouts: [workout({ entries: [entry({ note: 'hi' })] })] }))
    rejects(payload({ workouts: [workout({ entries: [{ exerciseId: 'a', sets: 1, reps: 1, weightKg: 0 }] })] }), /exactly/)
    rejects(payload({ workouts: [workout({ entries: [null] })] }))
  })

  it('caps the number of entries', () => {
    const many = (n: number) => Array.from({ length: n }, () => entry())
    rejects(payload({ workouts: [workout({ entries: many(LIMITS.maxEntries + 1) })] }), /at most/)
    expect(validatePayload(payload({ workouts: [workout({ entries: many(LIMITS.maxEntries) })] })).ok).toBe(true)
  })

  it('checks sets and reps are whole numbers in range', () => {
    for (const sets of [0, -1, 1.5, LIMITS.maxSets + 1, '3', null, NaN, Infinity]) {
      rejects(payload({ workouts: [workout({ entries: [entry({ sets })] })] }), /sets/)
    }
    for (const reps of [0, -1, 2.5, LIMITS.maxReps + 1, '8', null]) {
      rejects(payload({ workouts: [workout({ entries: [entry({ reps })] })] }), /reps/)
    }
  })

  it('checks weight is finite, in range and has at most two decimals', () => {
    for (const weightKg of [-1, LIMITS.maxWeightKg + 1, 1.234, '80', null, NaN, Infinity, -Infinity, 1e308]) {
      rejects(payload({ workouts: [workout({ entries: [entry({ weightKg })] })] }), /weightKg/)
    }
    for (const weightKg of [0, 2.5, 12.25, LIMITS.maxWeightKg]) {
      expect(validatePayload(payload({ workouts: [workout({ entries: [entry({ weightKg })] })] })).ok).toBe(true)
    }
  })

  it('checks perSide is a boolean and exerciseId is bounded text', () => {
    rejects(payload({ workouts: [workout({ entries: [entry({ perSide: 'yes' })] })] }), /perSide/)
    rejects(payload({ workouts: [workout({ entries: [entry({ perSide: 1 })] })] }), /perSide/)
    rejects(payload({ workouts: [workout({ entries: [entry({ exerciseId: '' })] })] }), /exerciseId/)
    rejects(payload({ workouts: [workout({ entries: [entry({ exerciseId: 7 })] })] }), /exerciseId/)
    rejects(payload({ workouts: [workout({ entries: [entry({ exerciseId: 'x'.repeat(LIMITS.maxExerciseIdLength + 1) })] })] }), /exerciseId/)
  })

  it('names the workout and exercise that failed', () => {
    const r = validatePayload(payload({ workouts: [workout(), workout({ entries: [entry(), entry({ sets: 0 })] })] }))
    expect(!r.ok && r.error).toMatch(/Workout 2, exercise 2/)
  })

  it('does not let a __proto__ key through', () => {
    const raw = JSON.parse('{"v":1,"workouts":[{"name":"A","entries":[],"__proto__":{"x":1}}]}')
    expect(validatePayload(raw).ok).toBe(false)
  })
})

describe('findUnknownExercises', () => {
  it('points at the exact workout and entry that is not in the catalog', () => {
    const known = new Set(['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Flyes', 'Pushups'])
    expect(findUnknownExercises(hebrew, known)).toEqual([])
    const bad: ImportPayload = {
      v: 1,
      workouts: [hebrew.workouts[1], { name: 'X', entries: [{ ...hebrew.workouts[0].entries[0], exerciseId: 'Nope' }] }],
    }
    expect(findUnknownExercises(bad, known)).toEqual([{ workoutIndex: 1, entryIndex: 0, exerciseId: 'Nope' }])
  })
})
