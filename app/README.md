# Volt app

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

Vite 8, React 19, TypeScript, react-router-dom (BrowserRouter), Dexie (IndexedDB), @dnd-kit (touch-friendly drag via a handle), vite-plugin-pwa (manifest, Workbox service worker, offline shell), Vitest + fake-indexeddb, `@fontsource-variable/archivo` (Archivo, self-hosted so it works offline; pinned to 5.2.8).

## Layout

- `src/db/` — Dexie schema (`db.ts`), types, and all data operations (`repo.ts`) with tests (`repo.test.ts`).
- `src/catalog/` — bundled exercise catalog + search/filter helpers. See `docs/exercise-catalog.md`.
- `src/screens/` — Home, Workouts, Workout view, Workout edit, Exercise view, Exercise edit.
- `src/theme.css` — **all** colours, gradients, spacing, radii, fonts and sizes as CSS variables (the approved tokens from `design/tokens.md`, dark only). `src/app.css` only uses `var(--*)`.
- `src/components/` — `Splash` (once per launch, only when the app opens on Home), `Logo`, `Icon`, `Photo` (greenscale thumbs, muscle tile), `Dose`, layouts (tab bar on Home/Workouts only).
- `public/icons/` — PNG icons rendered from `app-icon.svg` (a copy of `design/app-icon.svg`) with `node scripts/make-icons.mjs` (needs Google Chrome on macOS).
- `docs/screens/` — one screenshot per screen at 390×844, plus `compare/` side-by-sides against the design demo.

## Data model

`Workout { id, name, entries: ExerciseEntry[], createdAt, updatedAt, lastOpenedAt? }`
`ExerciseEntry { id, exerciseId (catalog id), sets, reps, weightKg, perSide, position }`

List order is creation order. `lastOpenedAt` is set when a workout screen is opened and drives Home: **Up next** = the workout after the last opened one, wrapping to the first (`src/db/upNext.ts`).

Entries are embedded in the workout so a reorder is one atomic write; `position` is renormalised to 0..n-1 on every write. Reordering in the UI saves on drop.

## Routes

`/`, `/workouts`, `/workouts/new`, `/workouts/:id`, `/workouts/:id/edit`, `/workouts/:id/exercises/new`, `/workouts/:id/exercises/:entryId`, `/workouts/:id/exercises/:entryId/edit`
