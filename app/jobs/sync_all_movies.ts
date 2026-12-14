import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import logger from '@adonisjs/core/services/logger'
import Movie from '#models/movie'
import SyncMovie from '#jobs/sync_movie'

export default class SyncAllMovies extends Job<Record<string, never>> {
  static options: JobOptions = {
    queue: 'tmdb',
  }

  async execute() {
    // On ne récupère que les ids : inutile de charger toutes les colonnes
    const movies = await Movie.query().select('id')

    if (movies.length === 0) {
      logger.info('Aucun film à synchroniser')
      return
    }

    // Un job SyncMovie par film, insérés en une seule fois en base
    await SyncMovie.dispatchMany(movies.map((movie) => ({ movieId: movie.id })))

    logger.info({ count: movies.length }, 'Synchro complète : jobs mis en file')
  }
}