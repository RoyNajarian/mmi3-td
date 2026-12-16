/*
|--------------------------------------------------------------------------
| Scheduler
|--------------------------------------------------------------------------
|
| This file is used to define scheduled jobs. You can schedule jobs to run
| at specific intervals using cron expressions or duration strings.
|
| Example:
|
|   import SendWeeklyReport from '#jobs/send_weekly_report'
|
|   SendWeeklyReport.schedule({ userId: 1 })
|     .cron('0 9 * * MON')
|     .run()
|
*/

import SyncAllMovies from '#jobs/sync_all_movies'
import ImportUpcomingMovies from '#jobs/import_upcoming_movies'

/**
 * Synchronisation complète du catalogue avec TMDB, chaque nuit à 3h (heure de Paris).
 * L'id fixe permet de mettre à jour la planification au redémarrage au lieu d'en créer une nouvelle.
 */
await SyncAllMovies.schedule({})
  .id('sync-all-movies') // identifiant unique : pas de doublon au redémarrage
  .cron('0 3 * * *') // minute 0, heure 3, tous les jours
  .timezone('Europe/Paris') // sinon ce serait 3h UTC, donc 4h à Paris en hiver
  .run() // écrit (ou met à jour) la planification en base

/**
 * Import des prochaines sorties chaque nuit à 2h30, avant la synchro de 3h.
 */
await ImportUpcomingMovies.schedule({})
  .id('import-upcoming-movies')
  .cron('30 2 * * *') // minute 30, heure 2
  .timezone('Europe/Paris')
  .run()