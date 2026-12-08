// Refreshes src/catalog/exercises.json from github.com/yuhonas/free-exercise-db.
// Usage: npm run sync-catalog
import { writeFile } from 'node:fs/promises'

const SRC = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'
const OUT = new URL('../src/catalog/exercises.json', import.meta.url)

const res = await fetch(SRC)
if (!res.ok) throw new Error(`fetch failed: ${res.status}`)
const all = await res.json()

// Keep only what the app uses (drops force/mechanic) to keep the bundle smaller.
const slim = all.map((e) => ({
  id: e.id,
  name: e.name,
  primaryMuscles: e.primaryMuscles,
  secondaryMuscles: e.secondaryMuscles,
  equipment: e.equipment ?? null,
  level: e.level,
  category: e.category,
  images: e.images,
  instructions: e.instructions,
}))
await writeFile(OUT, JSON.stringify(slim))
console.log(`wrote ${slim.length} exercises`)
