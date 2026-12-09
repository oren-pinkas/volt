# Volt app

Mobile-first PWA for gym sessions. v0 is local-only: data lives in the browser's IndexedDB, no accounts, no backend.

## Run

```bash
npm install
npm run dev          # dev server at http://localhost:5173/volt/ (service worker is only active in the production build)
npm run build        # type-check + production build into dist/
npm run preview      # serve dist/ at http://localhost:4173/volt/ (use this to try install/offline); open on phone via LAN
npm run deploy       # build and publish dist/ to the gh-pages branch (see Deploy)
node scripts/make-import-link.mjs workouts.json   # make an import link (see Importing workouts)
npm test             # vitest data-layer tests
npm run sync-catalog # refresh src/catalog/exercises.json from free-exercise-db
```

`.npmrc` pins the public npm registry, so installs behave the same on every machine.

## Deploy

The app is hosted on GitHub Pages at <https://oren-pinkas.github.io/volt/>, served from the root of the `gh-pages` branch.

- Everything lives under the sub-path `/volt/`. It is set once as `BASE` in `vite.config.ts`: Vite's `base`, the manifest `start_url` and `scope`, the service-worker navigation fallback, and the router `basename` (taken from `import.meta.env.BASE_URL`). Dev and preview use the same base, so local URLs match the live ones.
- `npm run deploy` builds, then `scripts/deploy.mjs` copies `dist/` onto `gh-pages` as one new commit and pushes it (no force). It adds `404.html` (a copy of `index.html`, so a deep link survives a hard reload on GitHub Pages) and `.nojekyll`.
- It pushes to `origin` with your normal git credentials. If those belong to a different GitHub account than the repo owner, pass the owner's token for that one command: `GH_TOKEN=$(gh auth token --user oren-pinkas) npm run deploy`.
- Pages must be enabled once: repo Settings → Pages → Deploy from a branch → `gh-pages` / root.
- Updates reach an installed app on its next launch: the service worker updates itself and the page reloads on the new version.

## Importing workouts

Workouts can be added from a link or a pasted code. There is no server, no account and no LLM call in the app: the whole workout list is inside the link, and the app only reads it.

- **Link:** `https://oren-pinkas.github.io/volt/import#<code>`. The code is in the URL fragment (after `#`), so it is never sent to a server and never goes into the path or query. The app reads it once and clears it from the address bar, so a reload does not offer the same import again.
- **Paste:** Workouts, then **Import** opens the same screen with a box that takes the full link or the bare code. Use this on iPhone, or when a link does not open the app.
- The preview shows each workout with its exercises in order, then **Save** adds them. Nothing is written before Save. Import only adds: existing workouts are never changed or deleted, and a workout whose name already exists is added as well (the preview says so).
- A workout with an `exerciseId` that is not in the bundled catalog is marked in the preview and left out of Save. The other workouts in the same link can still be saved.

### Payload

The code is this JSON, as UTF-8, then base64url (no padding). It is not compressed: a typical link is a few hundred to a few thousand characters.

```json
{
  "v": 1,
  "workouts": [
    {
      "name": "יום חזה",
      "entries": [
        { "exerciseId": "Barbell_Bench_Press_-_Medium_Grip", "sets": 4, "reps": 8, "weightKg": 80, "perSide": false },
        { "exerciseId": "Dumbbell_Flyes", "sets": 3, "reps": 12, "weightKg": 12.5, "perSide": true },
        { "exerciseId": "Pushups", "sets": 3, "reps": 15, "weightKg": 0, "perSide": false }
      ]
    }
  ]
}
```

- `v` must be exactly `1`. Any other version is rejected. Unknown keys anywhere are rejected.
- `entries` keeps its order. `exerciseId` is an `id` from `src/catalog/exercises.json`. `weightKg: 0` means bodyweight. `perSide` means the weight is per side.
- Limits: up to 20 workouts, up to 30 entries each, names 1 to 60 characters (Hebrew is fine; text-direction override characters and control characters are rejected), `sets` 1 to 20, `reps` 1 to 200 (whole numbers), `weightKg` 0 to 1000 with at most 2 decimals, `exerciseId` up to 120 characters, code up to 150,000 characters.
- The payload is treated as untrusted. All of it is checked before the preview, and everything is rendered as text.
- Encode, decode and validation live in `src/importer/payload.ts`. The app and the script below both use that one file.

### Making a link

```bash
node scripts/make-import-link.mjs workouts.json                 # link on the live site
node scripts/make-import-link.mjs workouts.json http://localhost:4173/volt/   # link for a local preview
node scripts/make-import-link.mjs --search "bench press"        # find exercise ids (id, name, muscle, equipment)
```

`workouts.json` is the payload above. The script runs the same validation as the app, plus the catalog check (an unknown `exerciseId` is an error there), prints the link on stdout and exits with 1 on any problem.

## Stack

Vite 8, React 19, TypeScript, react-router-dom (BrowserRouter), Dexie (IndexedDB), @dnd-kit (touch-friendly drag via a handle), vite-plugin-pwa (manifest, Workbox service worker, offline shell), Vitest + fake-indexeddb, `@fontsource-variable/archivo` (Archivo, self-hosted so it works offline; pinned to 5.2.8).

## Layout

- `src/db/` — Dexie schema (`db.ts`), types, and all data operations (`repo.ts`) with tests (`repo.test.ts`).
- `src/catalog/` — bundled exercise catalog + search/filter helpers. See `docs/exercise-catalog.md`.
- `src/screens/` — Home, Workouts, Workout view, Workout edit, Exercise view, Exercise edit, Import.
- `src/importer/` — import payload: encode, decode, validate (shared with `scripts/make-import-link.mjs`).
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
