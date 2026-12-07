import { imageUrl, type CatalogExercise } from '../catalog/catalog'

export function ExerciseThumb({ exercise }: { exercise: CatalogExercise | null | undefined }) {
  const src = exercise?.images[0]
  return src ? (
    <img className="thumb" src={imageUrl(src)} alt="" loading="lazy" />
  ) : (
    <div className="thumb" aria-hidden />
  )
}
