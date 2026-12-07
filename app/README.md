# Volt app (foundation)

Mobile-first PWA for gym sessions. v0 is local-only: data lives in the browser's IndexedDB, no accounts, no backend.

## Run

```bash
npm install
npm run dev          # dev server (service worker is only active in the production build)
npm run build        # type-check + production build into dist/
npm run preview      # serve dist/ (use this to try install/offline); open on phone via LAN
npm test             # vitest data-layer tests
npm run sync-catalog # refresh src/catalog/exercises.json from free-exercise-db
```

`.npmrc` pins the public npm registry (the global one points at a private registry).

## Stack

Vite 8, React 19, TypeScript, react-router-dom (BrowserRouter), Dexie (IndexedDB), @dnd-kit (touch-friendly drag via a handle), vite-plugin-pwa (manifest, Workbox service worker, offline shell), Vitest + fake-indexeddb.

## Layout

- `src/db/` — Dexie schema (`db.ts`), types, and all data operations (`repo.ts`) with tests (`repo.test.ts`).
- `src/catalog/` — bundled exercise catalog + search/filter helpers. See `docs/exercise-catalog.md`.
- `src/screens/` — Home, Workouts, Workout view, Workout edit, Exercise view, Exercise edit.
- `src/theme.css` — **all** colours, spacing, radii, fonts, tap sizes as CSS variables. `src/app.css` only uses `var(--*)`. Drop the approved design tokens into `theme.css`.
- `public/icons/` — placeholder solid-colour icons (`scripts/make-icons.mjs`). Replace with the real logo; add a splash later.

## Data model

`Workout { id, name, entries: ExerciseEntry[], createdAt, updatedAt }`
`ExerciseEntry { id, exerciseId (catalog id), sets, reps, weightKg, perSide, position }`

Entries are embedded in the workout so a reorder is one atomic write; `position` is renormalised to 0..n-1 on every write. Reordering in the UI saves on drop.

## Routes

`/`, `/workouts`, `/workouts/new`, `/workouts/:id`, `/workouts/:id/edit`, `/workouts/:id/exercises/new`, `/workouts/:id/exercises/:entryId`, `/workouts/:id/exercises/:entryId/edit`
