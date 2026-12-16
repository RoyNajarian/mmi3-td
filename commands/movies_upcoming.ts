import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import upcomingImport from '#services/upcoming_import_service'
import ImportUpcomingMovies from '#jobs/import_upcoming_movies'

export default class MoviesUpcoming extends BaseCommand {
  static commandName = 'movies:upcoming'
  static description = 'Importe les prochaines sorties en salle en France depuis TMDB'

  static options: CommandOptions = { startApp: true }

  @flags.boolean({ description: "Confie l'import au worker" })
  declare queue: boolean

  async run() {
    if (this.queue) {
      await ImportUpcomingMovies.dispatch({})
      this.logger.success('Import des prochaines sorties mis en file')
      return
    }

    const { created, updated } = await upcomingImport.import()
    this.logger.success(`${created} film(s) ajouté(s), ${updated} film(s) mis à jour`)
  }
}