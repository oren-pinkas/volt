// Builds a Volt import link from a JSON file, using the same encode / validate code as the app.
//
//   node scripts/make-import-link.mjs workouts.json [baseUrl]
//   node scripts/make-import-link.mjs --search "bench press"     # find exercise ids
//
// The JSON file is the import payload: { "v": 1, "workouts": [{ "name", "entries": [...] }] }
// (see "Importing workouts" in README.md). baseUrl defaults to the GitHub Pages site.
// Prints the link on stdout; problems and a summary go to stderr, with exit code 1 on any error.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const DEFAULT_BASE = 'https://oren-pinkas.github.io/volt/'
const root = fileURLToPath(new URL('..', import.meta.url))
const die = (msg) => {
  console.error(msg)
  process.exit(1)
}

const catalog = JSON.parse(readFileSync(new URL('../src/catalog/exercises.json', import.meta.url), 'utf8'))

const args = process.argv.slice(2)

if (args[0] === '--search') {
  const words = args.slice(1).join(' ').toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) die('Usage: node scripts/make-import-link.mjs --search "bench press"')
  const hits = catalog.filter((e) => words.every((w) => `${e.name} ${e.id}`.toLowerCase().includes(w)))
  for (const e of hits.slice(0, 40)) console.log(`${e.id}\t${e.name}\t${e.primaryMuscles.join(', ')}\t${e.equipment ?? 'no equipment'}`)
  if (hits.length > 40) console.error(`...and ${hits.length - 40} more, narrow the search.`)
  if (hits.length === 0) die('No exercise matches.')
  process.exit(0)
}

const [file, baseArg = DEFAULT_BASE] = args
if (!file) die('Usage: node scripts/make-import-link.mjs <workouts.json> [baseUrl]')

let raw
try {
  raw = JSON.parse(readFileSync(file, 'utf8'))
} catch (err) {
  die(`Cannot read ${file} as JSON: ${err.message}`)
}

// Load the app's own module, so the script cannot drift from what the app accepts.
const { module: payload } = await runnerImport(`${root}src/importer/payload.ts`, { configFile: false, logLevel: 'silent' })

const checked = payload.validatePayload(raw)
if (!checked.ok) die(`Invalid payload: ${checked.error}`)

const unknown = payload.findUnknownExercises(checked.value, new Set(catalog.map((e) => e.id)))
if (unknown.length > 0) {
  const lines = unknown.map((u) => `  Workout ${u.workoutIndex + 1}, exercise ${u.entryIndex + 1}: "${u.exerciseId}" is not in the catalog`)
  die(`Unknown exercise ids (find ids with --search):\n${lines.join('\n')}`)
}

const code = payload.encodePayload(checked.value)
// Round-trip through the app's own decoder before handing the link out.
const back = payload.parseImport(code)
if (!back.ok || JSON.stringify(back.value) !== JSON.stringify(checked.value)) die('Internal error: the code did not decode back to the same payload.')

const base = baseArg.endsWith('/') ? baseArg : `${baseArg}/`
const link = `${base}import#${code}`
const count = checked.value.workouts.length
console.error(`${count} workout${count === 1 ? '' : 's'}, ${code.length} characters of code.`)
console.log(link)
