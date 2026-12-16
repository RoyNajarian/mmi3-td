import MovieCard from '~/components/movie_card'
import { type Data } from '@generated/data'
import { Link } from '@adonisjs/inertia/react'

type MovieSummary = Data.Movie.Variants['toSummary']

// Générique : le rail accepte n'importe quelle variante qui contient au moins le résumé
type MovieRailProps<T extends MovieSummary> = {
  title: string
  movies: T[]
  // Afficher le lien "Tout voir" (oui par défaut, pour ne rien changer aux autres rails)
  showAllLink?: boolean
  // Texte sous le titre de chaque carte, calculé à partir du film
  meta?: (movie: T) => string
}

export default function MovieRail<T extends MovieSummary>({
  title,
  movies,
  showAllLink = true,
  meta,
}: MovieRailProps<T>) {
  if (movies.length === 0) {
    return null
  }

  return (
    <section className="rail">
      <div className="rail-header">
        <h2>{title}</h2>
        {showAllLink && <Link route="movies.index">Tout voir ›</Link>}
      </div>

      <ul className="movie-grid">
        {movies.map((movie) => (
          <li key={movie.id}>
            <MovieCard movie={movie} meta={meta?.(movie)} />
          </li>
        ))}
      </ul>
    </section>
  )
}