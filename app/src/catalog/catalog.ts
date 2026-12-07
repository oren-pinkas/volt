import { useEffect, useMemo, useState } from 'react'
import { groupOf, type Group } from './muscles'

export interface CatalogExercise {
  id: string
  name: string
  primaryMuscles: string[]
  secondaryMuscles: string[]
  equipment: string | null
  level: string
  category: string
  /** paths relative to the image base, e.g. "3_4_Sit-Up/0.jpg" */
  images: string[]
  instructions: string[]
}

const IMAGE_BASE = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/'

export const imageUrl = (path: string) => IMAGE_BASE + path

let cache: Promise<CatalogExercise[]> | undefined

/** The catalog JSON is bundled (works offline) but loaded lazily as its own chunk. */
export function loadCatalog(): Promise<CatalogExercise[]> {
  cache ??= import('./exercises.json').then((m) => m.default as CatalogExercise[])
  return cache
}

export function useCatalog() {
  const [catalog, setCatalog] = useState<CatalogExercise[] | null>(null)
  useEffect(() => {
    let alive = true
    loadCatalog().then((c) => alive && setCatalog(c))
    return () => {
      alive = false
    }
  }, [])
  return catalog
}

/** id → exercise lookup; empty until the catalog has loaded. */
export function useCatalogMap(): Map<string, CatalogExercise> {
  const catalog = useCatalog()
  return useMemo(() => new Map(catalog?.map((e) => [e.id, e])), [catalog])
}

export function useCatalogExercise(id: string | undefined): CatalogExercise | null | undefined {
  const catalog = useCatalog()
  if (!catalog) return undefined // loading
  return catalog.find((e) => e.id === id) ?? null // null = not in catalog
}

export function filterCatalog(
  catalog: CatalogExercise[],
  query: string,
  group: Group | null,
): CatalogExercise[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return catalog.filter(
    (e) =>
      (!group || e.primaryMuscles.some((m) => groupOf(m) === group)) &&
      words.every((w) => e.name.toLowerCase().includes(w)),
  )
}
