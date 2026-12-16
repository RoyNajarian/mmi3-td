import { Job, exponentialBackoff } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import logger from '@adonisjs/core/services/logger'
import upcomingImport from '#services/upcoming_import_service'

export default class ImportUpcomingMovies extends Job<Record<string, never>> {
  static options: JobOptions = {
    queue: 'tmdb',
    maxRetries: 3,
    retry: {
      backoff: exponentialBackoff({ baseDelay: '1m', maxDelay: '10m', multiplier: 2 }),
    },
  }

  async execute() {
    const result = await upcomingImport.import()
    logger.info(result, 'Prochaines sorties importées')
  }

  async failed(error: Error) {
    logger.error({ err: error }, "Échec définitif de l'import des prochaines sorties")
  }
}