# Exercise catalog

**Choice: [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db)**, bundled in the app.
Verified by fetching it on 2026-12-07. wger.de and ExerciseDB were not needed because this one meets every requirement.

## What was verified

| Item | Finding |
|---|---|
| Source file | `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json` (~1.0 MB raw) |
| Records | **880**, all with unique `id`. 873 have images, 7 have none (Burpees, Fan Bike, Jumping Jacks, Kettlebell Halo, Kettlebell Halo with Overhead Extension, Kettlebell Overhead Triceps Extension, Shadow Boxing). The app shows a grey placeholder for those. |
| Fields | `id`, `name`, `primaryMuscles[]`, `secondaryMuscles[]`, `equipment` (nullable), `level`, `category`, `force`, `mechanic`, `instructions[]`, `images[]` |
| Muscle groups (primary) | 17: quadriceps, shoulders, abdominals, chest, hamstrings, triceps, biceps, lats, middle back, calves, lower back, forearms, glutes, traps, adductors, neck, abductors. Used for the picker's filter chips. |
| Equipment | 13 values incl. barbell, dumbbell, body only, cable, machine, kettlebells, bands, other (77 records have `null`) |
| Categories | strength, stretching, plyometrics, olympic weightlifting, powerlifting, cardio, strongman |
| Images | JPEG, **2 per exercise** (start/end position, ~38 KB each). `images[]` holds paths like `3_4_Sit-Up/0.jpg`. |
| Image URL pattern | `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<path>` or the jsDelivr mirror `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/<path>`. Both return 200, `image/jpeg`, `access-control-allow-origin: *`. |
| Licence | **Unlicense (public domain)** per the GitHub licence API and the repo's `UNLICENSE`. No key, no attribution required. |
| Maintenance | Active: last push 2026-12-06, ~2.2k stars. |

## How the app uses it

- `scripts/sync-catalog.mjs` (`npm run sync-catalog`) downloads `exercises.json`, drops `force`/`mechanic`, and writes `src/catalog/exercises.json` (~840 KB). The slimmed file is committed, so the app builds without network.
- `src/catalog/catalog.ts` loads it with a dynamic `import()` (its own ~160 KB gzip chunk). Workouts store only the catalog `id` (`exerciseId`), never a copy of the exercise.
- Offline: the catalog chunk is in the service worker precache. Images load from **jsDelivr** (CDN, same bytes as the repo) and are cached by a `CacheFirst` runtime route (`exercise-images`, up to 1000 entries, 1 year). Exercises you have already seen show their pictures offline; unseen ones fall back to a grey box.
- Verified in Chrome with the server stopped: deep link rendered the shell, catalog (880) loaded from cache.

## Risks / notes

- `exerciseId` is the upstream `id`. If upstream renames or removes an id, the entry still renders (falls back to showing the raw id) but loses its picture. Catalog is bundled as a snapshot, so this only happens after running `sync-catalog`. Re-check removed ids before committing a refreshed snapshot.
- Images are not bundled (880 × 2 × ~38 KB is ~65 MB). To make every picture available offline up front, add a "download all images" action that fetches them into the `exercise-images` cache. Not built in v0.
- Image pairs are two photos (start/end), not video or GIF.
- Muscle names are lower-case strings from the source, title-cased only for display.

## Alternatives

Not fetched or compared: free-exercise-db met every requirement, so wger.de (REST API) and ExerciseDB (hosted API) were skipped. Their licences, limits and image formats are unverified. Revisit only if free-exercise-db's photos prove too limited for the approved design.
