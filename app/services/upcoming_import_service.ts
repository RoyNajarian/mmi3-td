import Movie from '#models/movie'
import tmdb, { type TmdbMovie } from '#services/tmdb_service'
import { toMovieAttributes } from '#services/movie_sync_service'
import { DateTime } from 'luxon'

// Limite raisonnable : 10 pages de 20 films, soit 200 films au maximum
const MAX_PAGES = 10

export interface UpcomingImportResult {
  created: number
  updated: number
}

export class UpcomingImportService {
  /**
   * Importe les prochaines sorties en France.
   * Un film déjà connu est mis à jour, jamais dupliqué.
   */
  async import(): Promise<UpcomingImportResult> {
    // "Aujourd'hui" en heure de Paris, au format AAAA-MM-JJ comme les dates TMDB
    const today = DateTime.now().setZone('Europe/Paris').toISODate() ?? ''

    // Map indexée par tmdbId : un film présent sur deux pages n'est gardé qu'une fois
    const movies = new Map<number, TmdbMovie>()

    let page = 1
    let totalPages = 1
    do {
      const response = await tmdb.upcoming(page)
      totalPages = response.total_pages

      for (const movie of response.results) {
        // Deux dates AAAA-MM-JJ se comparent correctement comme du texte
        if (movie.release_date && movie.release_date >= today) {
          movies.set(movie.id, movie)
        }
      }

      page++
    } while (page <= totalPages && page <= MAX_PAGES)

    if (movies.size === 0) {
      return { created: 0, updated: 0 }
    }

    // On regarde lesquels existent déjà, pour compter les ajouts et les mises à jour
    const tmdbIds = [...movies.keys()]
    const existing = await Movie.query().whereIn('tmdb_id', tmdbIds).select('tmdb_id')

    // Crée les nouveaux films, met à jour ceux qui existent (clé : tmdbId)
    await Movie.updateOrCreateMany('tmdbId', [...movies.values()].map(toMovieAttributes))

    return {
      created: tmdbIds.length - existing.length,
      updated: existing.length,
    }
  }
}

export default new UpcomingImportService()