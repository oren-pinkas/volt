/**
 * Import payload: a versioned JSON document, encoded as UTF-8 then base64url, carried in the
 * URL fragment (`.../import#<code>`). Pure code with no browser or database dependency, so the
 * app and `scripts/make-import-link.mjs` run the exact same encode / decode / validate.
 *
 * The payload is untrusted input (anyone can send a link), so validation is strict: exact keys,
 * exact types, whole-number and range checks, size caps, and an unknown version is rejected.
 */

export const PAYLOAD_VERSION = 1

export const LIMITS = {
  /** raw code length, checked before any decoding */
  maxCodeLength: 150_000,
  maxWorkouts: 20,
  maxEntries: 30,
  maxNameLength: 60,
  maxExerciseIdLength: 120,
  maxSets: 20,
  maxReps: 200,
  maxWeightKg: 1000,
} as const

export interface ImportEntry {
  /** id in the bundled exercise catalog */
  exerciseId: string
  sets: number
  reps: number
  /** 0 means bodyweight */
  weightKg: number
  /** the weight is per side (each dumbbell, each end of the bar) */
  perSide: boolean
}

export interface ImportWorkout {
  name: string
  /** in workout order */
  entries: ImportEntry[]
}

export interface ImportPayload {
  v: typeof PAYLOAD_VERSION
  workouts: ImportWorkout[]
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }

const ok = <T>(value: T): Result<T> => ({ ok: true, value })
const fail = (error: string): Result<never> => ({ ok: false, error })

/* ---------- encode / decode ---------- */

/** JSON → UTF-8 → base64url (no padding). Does not validate; call validatePayload first. */
export function encodePayload(payload: ImportPayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Accepts the full link or the bare code and returns the bare code: everything after the
 * first "#" if there is one, with whitespace and line breaks removed (pasted codes often wrap).
 */
export function extractCode(input: string): string {
  const hash = input.indexOf('#')
  const code = hash === -1 ? input : input.slice(hash + 1)
  return code.replace(/\s+/g, '')
}

/** base64url → UTF-8 → JSON. Returns the parsed value, not yet validated. */
export function decodeCode(code: string): Result<unknown> {
  if (!code) return fail('There is nothing to import.')
  if (code.length > LIMITS.maxCodeLength) return fail('This code is too long to import.')
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(code)) return fail('This is not a valid import code.')
  try {
    const base64 = code.replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    return ok(JSON.parse(text) as unknown)
  } catch {
    return fail('This is not a valid import code.')
  }
}

/** Full pipeline for what the user pasted or opened: link-or-code → decoded → validated. */
export function parseImport(input: string): Result<ImportPayload> {
  const decoded = decodeCode(extractCode(input))
  return decoded.ok ? validatePayload(decoded.value) : decoded
}

/* ---------- validation ---------- */

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x)

/** Exactly these keys: none missing, none extra. */
function hasExactKeys(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(obj)
  return own.length === keys.length && keys.every((k) => Object.prototype.hasOwnProperty.call(obj, k))
}

// Text-direction overrides and isolates can make a name display as something it is not.
const BIDI_OVERRIDES = /[‪-‮⁦-⁩]/
const CONTROL_CHARS = /\p{Cc}/u

const isWholeNumber = (x: unknown, min: number, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max

/** Finite, in range, at most two decimals. */
const isWeight = (x: unknown): x is number =>
  typeof x === 'number' &&
  Number.isFinite(x) &&
  x >= 0 &&
  x <= LIMITS.maxWeightKg &&
  Math.abs(x * 100 - Math.round(x * 100)) < 1e-6

function validateEntry(raw: unknown, where: string): Result<ImportEntry> {
  if (!isObject(raw) || !hasExactKeys(raw, ['exerciseId', 'sets', 'reps', 'weightKg', 'perSide'])) {
    return fail(`${where}: must have exactly exerciseId, sets, reps, weightKg and perSide.`)
  }
  const { exerciseId, sets, reps, weightKg, perSide } = raw
  if (typeof exerciseId !== 'string' || exerciseId.length < 1 || exerciseId.length > LIMITS.maxExerciseIdLength) {
    return fail(`${where}: exerciseId must be text of 1 to ${LIMITS.maxExerciseIdLength} characters.`)
  }
  if (!isWholeNumber(sets, 1, LIMITS.maxSets)) return fail(`${where}: sets must be a whole number from 1 to ${LIMITS.maxSets}.`)
  if (!isWholeNumber(reps, 1, LIMITS.maxReps)) return fail(`${where}: reps must be a whole number from 1 to ${LIMITS.maxReps}.`)
  if (!isWeight(weightKg)) return fail(`${where}: weightKg must be a number from 0 to ${LIMITS.maxWeightKg} with at most 2 decimals.`)
  if (typeof perSide !== 'boolean') return fail(`${where}: perSide must be true or false.`)
  return ok({ exerciseId, sets, reps, weightKg, perSide })
}

function validateWorkout(raw: unknown, where: string): Result<ImportWorkout> {
  if (!isObject(raw) || !hasExactKeys(raw, ['name', 'entries'])) {
    return fail(`${where}: must have exactly name and entries.`)
  }
  if (typeof raw.name !== 'string') return fail(`${where}: name must be text.`)
  const name = raw.name.trim()
  if (name.length < 1 || [...name].length > LIMITS.maxNameLength) {
    return fail(`${where}: name must be 1 to ${LIMITS.maxNameLength} characters.`)
  }
  if (CONTROL_CHARS.test(name) || BIDI_OVERRIDES.test(name)) {
    return fail(`${where}: name contains characters that are not allowed.`)
  }
  if (!Array.isArray(raw.entries)) return fail(`${where}: entries must be a list.`)
  if (raw.entries.length > LIMITS.maxEntries) return fail(`${where}: at most ${LIMITS.maxEntries} exercises per workout.`)
  const entries: ImportEntry[] = []
  for (let i = 0; i < raw.entries.length; i++) {
    const entry = validateEntry(raw.entries[i], `${where}, exercise ${i + 1}`)
    if (!entry.ok) return entry
    entries.push(entry.value)
  }
  return ok({ name, entries })
}

/** Strict structural check of a decoded payload. Returns a clean copy (names trimmed). */
export function validatePayload(raw: unknown): Result<ImportPayload> {
  if (!isObject(raw) || !hasExactKeys(raw, ['v', 'workouts'])) {
    return fail('This is not a Volt workout import.')
  }
  if (raw.v !== PAYLOAD_VERSION) return fail('This import is from a version of Volt this app does not understand.')
  if (!Array.isArray(raw.workouts)) return fail('This is not a Volt workout import.')
  if (raw.workouts.length < 1) return fail('There are no workouts in this import.')
  if (raw.workouts.length > LIMITS.maxWorkouts) return fail(`At most ${LIMITS.maxWorkouts} workouts can be imported at once.`)
  const workouts: ImportWorkout[] = []
  for (let i = 0; i < raw.workouts.length; i++) {
    const workout = validateWorkout(raw.workouts[i], `Workout ${i + 1}`)
    if (!workout.ok) return workout
    workouts.push(workout.value)
  }
  return ok({ v: PAYLOAD_VERSION, workouts })
}

/* ---------- catalog check ---------- */

export interface UnknownExercise {
  workoutIndex: number
  entryIndex: number
  exerciseId: string
}

/**
 * Entries whose exerciseId is not in the bundled catalog. Separate from validatePayload so the
 * app can show them next to the right entry in the preview instead of rejecting the whole link.
 */
export function findUnknownExercises(payload: ImportPayload, knownIds: ReadonlySet<string>): UnknownExercise[] {
  const unknown: UnknownExercise[] = []
  payload.workouts.forEach((w, workoutIndex) =>
    w.entries.forEach((e, entryIndex) => {
      if (!knownIds.has(e.exerciseId)) unknown.push({ workoutIndex, entryIndex, exerciseId: e.exerciseId })
    }),
  )
  return unknown
}
