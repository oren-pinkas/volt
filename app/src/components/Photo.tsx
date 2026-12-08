import { imageUrl, type CatalogExercise } from '../catalog/catalog'

/** Small exercise photo: greyscale with the green gradient multiplied on top. */
export function Thumb({ exercise }: { exercise: CatalogExercise | null | undefined }) {
  const src = exercise?.images[0]
  return (
    <span className="photo thumb" aria-hidden="true">
      {src && <img src={imageUrl(src)} alt="" loading="lazy" />}
    </span>
  )
}

/** Two-letter muscle tile used in the catalog picker. */
export function MuscleTile({ mono }: { mono: string }) {
  return (
    <span className="mono" aria-hidden="true">
      {mono}
    </span>
  )
}
