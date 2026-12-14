import { Job, exponentialBackoff } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import logger from '@adonisjs/core/services/logger'
import { HTTPError } from 'ky'
import Movie from '#models/movie'
import movieSync from '#services/movie_sync_service'

interface SyncMoviePayload {
  // On stocke l'id local, pas l'objet Movie : le payload est enregistré en JSON
  movieId: number
}

export default class SyncMovie extends Job<SyncMoviePayload> {
  static options: JobOptions = {
    // Les jobs TMDB vont dans la file dédiée
    queue: 'tmdb',
    // Nombre de nouvelles tentatives avant l'échec définitif
    maxRetries: 5,
    retry: {
      // Délai qui augmente à chaque tentative : environ 10 s, 20 s, 40 s… plafonné à 10 min
      backoff: exponentialBackoff({ baseDelay: '10s', maxDelay: '10m', multiplier: 2 }),
    },
  }

  async execute() {
    const { movieId } = this.payload

    // find() renvoie null au lieu de lever une erreur si le film n'existe plus
    const movie = await Movie.find(movieId)
    if (!movie) {
      logger.info({ movieId }, 'Film supprimé de la base avant la synchro, rien à faire')
      return
    }

    try {
      const changes = await movieSync.sync(movie)
      logger.info(
        { movieId, attempt: this.context.attempt, changes: changes.length },
        'Film synchronisé'
      )
    } catch (error) {
      // 404 : le film n'existe plus chez TMDB, réessayer ne servirait à rien
      if (error instanceof HTTPError && error.response.status === 404) {
        logger.warn({ movieId, tmdbId: movie.tmdbId }, 'Film introuvable chez TMDB (404), pas de nouvelle tentative')
        return
      }
      
      logger.warn(
        { movieId, attempt: this.context.attempt, err: error },
        'Échec de la synchro, nouvelle tentative prévue'
      )
      throw error
    }
  }

  /**
   * Appelé par le worker uniquement quand toutes les tentatives ont échoué.
   */
  async failed(error: Error) {
    logger.error({ movieId: this.payload.movieId, err: error }, 'Échec définitif de la synchro du film')
  }
}