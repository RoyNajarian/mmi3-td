import { BaseCommand, args, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { HTTPError } from 'ky'
import { DateTime } from 'luxon'
import Movie from '#models/movie'
import movieSync from '#services/movie_sync_service'
import SyncMovie from '#jobs/sync_movie'
import SyncAllMovies from '#jobs/sync_all_movies'

// Longueur maximale d'une valeur dans le tableau (pour les synopsis)
const MAX_LENGTH = 60

export default class MoviesSync extends BaseCommand {
  static commandName = 'movies:sync'
  static description = 'Met à jour un film, ou tout le catalogue, depuis TMDB'

  // Démarre l'application (base de données, modèles) avant d'exécuter run()
  static options: CommandOptions = { startApp: true }

  // Argument facultatif : node ace movies:sync 42
  @args.string({ description: 'Identifiant local du film', required: false })
  declare id?: string

  // Option : node ace movies:sync 42 --queue
  @flags.boolean({ description: 'Met le job en file, le worker le traite' })
  declare queue: boolean

  // Option : node ace movies:sync --all
  @flags.boolean({ description: 'Lance la mise à jour complète du catalogue' })
  declare all: boolean

  async run() {
    // --all : on délègue tout au job de l'étape 3
    if (this.all) {
      await SyncAllMovies.dispatch({})
      this.logger.success('Mise à jour complète mise en file, le worker va traiter le catalogue')
      return
    }

    // Ni identifiant ni --all : erreur
    if (!this.id) {
      return this.fail('Indiquez un identifiant de film, ou --all pour tout le catalogue')
    }

    const movieId = Number(this.id)
    const movie = Number.isInteger(movieId) ? await Movie.find(movieId) : null
    if (!movie) {
      return this.fail(`Aucun film avec l'identifiant "${this.id}"`)
    }

    // --queue : on met le job en file au lieu de le traiter ici
    if (this.queue) {
      await SyncMovie.dispatch({ movieId: movie.id })
      this.logger.success(`Synchro de "${movie.title}" mise en file`)
      return
    }

    // Sans option : mise à jour immédiate avec le service de l'étape 2
    let changes
    try {
      changes = await movieSync.sync(movie)
    } catch (error) {
      if (error instanceof HTTPError && error.response.status === 404) {
        return this.fail(`"${movie.title}" est introuvable chez TMDB (tmdbId ${movie.tmdbId})`)
      }
      throw error
    }

    if (changes.length === 0) {
      this.logger.info(`"${movie.title}" est déjà à jour, aucun changement`)
      return
    }

    const table = this.ui.table()
    table.head(['Colonne', 'Avant', 'Après'])
    for (const change of changes) {
      table.row([change.column, format(change.before), format(change.after)])
    }
    table.render()
  }

  /**
   * Affiche une erreur et termine la commande avec un code de sortie non nul.
   */
  private fail(message: string) {
    this.logger.error(message)
    this.exitCode = 1
  }
}

/**
 * Transforme une valeur en texte lisible, tronqué si trop long.
 */
function format(value: unknown): string {
  if (value === null || value === undefined) return '(vide)'
  const text = DateTime.isDateTime(value) ? (value.toISODate() ?? '') : String(value)
  return text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH - 1)}…` : text
}