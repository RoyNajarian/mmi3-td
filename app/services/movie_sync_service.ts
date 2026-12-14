import Movie from '#models/movie'
import tmdb, { type TmdbMovie } from '#services/tmdb_service'
import { DateTime } from 'luxon'

/**
 * Un changement détecté sur une colonne lors d'une synchronisation.
 */
export interface MovieChange {
  column: string
  before: unknown
  after: unknown
}

/**
 * Conversion "film TMDB → attributs du modèle Movie".
 * C'est le SEUL endroit du projet où cette correspondance est écrite :
 * le seeder et la synchronisation l'utilisent tous les deux.
 */
export function toMovieAttributes(movie: TmdbMovie) {
  return {
    tmdbId: movie.id,
    title: movie.title,
    originalTitle: movie.original_title,
    // TMDB renvoie "" quand il n'y a pas de synopsis : on stocke null
    overview: movie.overview || null,
    posterPath: movie.poster_path,
    backdropPath: movie.backdrop_path,
    // TMDB envoie "AAAA-MM-JJ" (ou "" si inconnue), le modèle attend une DateTime Luxon
    releaseDate: movie.release_date ? DateTime.fromISO(movie.release_date) : null,
    voteAverage: movie.vote_average,
    voteCount: movie.vote_count,
    popularity: movie.popularity,
    originalLanguage: movie.original_language,
  }
}

export class MovieSyncService {
  /**
   * Met à jour un film de la base à partir de sa fiche TMDB.
   * Renvoie la liste des colonnes modifiées (vide si le film était déjà à jour).
   */
  async sync(movie: Movie): Promise<MovieChange[]> {
    // 1. On récupère la fiche à jour chez TMDB
    const details = await tmdb.details(movie.tmdbId)

    // 2. On applique les nouvelles valeurs sur le modèle, en mémoire seulement
    movie.merge(toMovieAttributes(details))

    // 3. $dirty ne contient que les attributs dont la valeur a réellement changé,
    //    $original contient les valeurs lues en base
    const changes: MovieChange[] = Object.entries(movie.$dirty).map(([column, after]) => ({
      column,
      before: movie.$original[column],
      after,
    }))

    // 4. On n'écrit en base que s'il y a au moins un changement
    if (changes.length > 0) {
      await movie.save()
    }

    return changes
  }
}

export default new MovieSyncService()