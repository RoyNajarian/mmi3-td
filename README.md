# TP Synchro TMDB : Roy Najarian

## Lancer le projet
npm install
cp .env.example .env
node ace migration:run
node ace db:seed
npm run dev
node ace queue:work --queue=tmdb

## Ma démarche

### Étape 1 : installer la file
Jusqu'ici, mon application n'utilisait que le serveur HTTP, qui faisait tout pendant la requête. Le TP veut que l'on puisse par exemple synchroniser 300 films sans pour autant faire attendre l'utilisateur. J'ai donc installé une file avec le driver database : une table SQLite où le code dépose des tâches, et un worker, un process Node séparé, qui lit cette table et exécute les tâches une par une. La migration a créé deux tables : queue_jobs pour les tâches et queue_schedules pour les planifications. J'ai exclu ces deux tables de database/schema.ts dans config/database.ts, parce que ce ne sont pas des modèles de mon application.

### Étape 2 : mettre à jour un film depuis TMDB
J'ai créé un service, app/services/movie_sync_service.ts, qui récupère la fiche d'un film chez TMDB et met à jour ses colonnes en base. Il utilise $dirty de Lucid pour savoir ce qui a changé, n'enregistre que s'il y a des changements, et renvoie la liste des colonnes modifiées avec l'ancienne et la nouvelle valeur. La conversion « film TMDB → modèle » est dans une seule fonction, toMovieAttributes(), utilisée aussi par le seeder. Pour vérifier, j'ai modifié le titre et la popularité du film 1 dans le REPL, puis lancé la synchro : elle a remis les bonnes valeurs, et un deuxième appel n'a rien renvoyé.

### Étape 3 : les jobs de synchronisation
J'ai créé deux jobs dans la file tmdb. SyncMovie met à jour un film. En cas d'erreur il est retenté avec un délai qui augmente, sauf pour une 404 où il écrit juste un avertissement. SyncAllMovies met en file un SyncMovie par film. J'ai testé depuis le REPL avec le worker lancé, les 99 films ont été traités. Un job par film, c'est pour qu'un film en échec soit retenté seul sans bloquer les autres.

### Étape 4 : planifier la synchronisation
Dans start/scheduler.ts, j'ai planifié SyncAllMovies chaque nuit à 3h, heure de Paris. C'est le serveur qui enregistre la planification au démarrage, et le worker qui la lance. Avec un id fixe, redémarrer le serveur ne crée pas de doublon. J'ai vérifié avec node ace queue:scheduler:list après deux redémarrages, puis je l'ai déclenchée tout de suite avec trigger() dans le REPL.

### Étape 5 : la commande movies:sync
J'ai créé la commande commands/movies_sync.ts. Avec un identifiant, elle met le film à jour tout de suite et affiche un tableau des changements, avec les textes longs tronqués. Avec --queue elle met le job en file, et avec --all elle lance la mise à jour complète. Un film déjà à jour affiche un message, et un identifiant inconnu, un film absent de TMDB ou une commande sans argument affichent une erreur avec un code de sortie à 1. J'ai vérifié avec echo $? après chaque erreur.

### Étape 6 : importer les prochaines sorties
J'ai créé un service, app/services/upcoming_import_service.ts, qui lit les prochaines sorties en France chez TMDB (10 pages maximum) et ne garde que les films qui sortent aujourd'hui ou plus tard. Un film déjà connu est mis à jour au lieu d'être dupliqué. Ce service est utilisé par le job ImportUpcomingMovies, planifié chaque nuit à 2h30 avant la synchro de 3h, par la commande movies:upcoming et par le seeder. Avant l'import il y avait 2 films à venir en base. La commande a ajouté 56 films, et la relancer juste après en a ajouté 0.

### Étape 7 : la section « Prochainement au cinéma »
Dans HomeController, j'ai ajouté une requête pour les 6 prochaines sorties triées par date, et filtré la bannière pour qu'elle ne montre qu'un film déjà sorti. La date en toutes lettres est formatée côté serveur avec Luxon dans une nouvelle variante du transformer (toUpcoming), pour éviter le décalage de fuseau dans le navigateur. MovieRail a deux options : masquer « Tout voir » et remplacer l'année et la note par un autre texte. Par défaut rien ne change, donc les autres rails gardent leur affichage. Si la liste est vide, le rail ne s'affiche pas.

#### Pourquoi une file plutôt qu'une boucle lancée par un cron ?
Avec une file, chaque film est un job indépendant stocké en base, donc un échec ne bloque pas les autres, il est retenté tout seul et rien n'est perdu si le worker redémarre, alors qu'une boucle s'arrête au premier plantage et que la crontab n'est pas versionnée avec le code.