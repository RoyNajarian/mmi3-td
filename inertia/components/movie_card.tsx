import { type Data } from '@generated/data'
import { Link } from '@adonisjs/inertia/react'

type MovieCardProps = {
  movie: Data.Movie.Variants['toSummary']
  // Texte affiché sous le titre ; par défaut "année · note"
  meta?: string
}

export default function MovieCard({ movie, meta }: MovieCardProps) {
  return (
    <Link route="movies.show" routeParams={{ id: movie.id }}>
      {movie.posterUrl ? (
        <img src={movie.posterUrl} alt={movie.title} loading="lazy" />
      ) : (
        <div className="poster-placeholder">Pas d&apos;affiche</div>
      )}
      <h3>{movie.title}</h3>
      <p>{meta ?? `${movie.releaseYear ?? '—'} · ${movie.voteAverage.toFixed(1)}/10`}</p>
    </Link>
  )
}
