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

#### Quels process tournent quand l'application fonctionne ? Qui enregistre une planification, qui l'exécute ?
Deux process tournent en permanence, le serveur HTTP et le worker. Le serveur enregistre les planifications en base au démarrage, et le worker les exécute quand l'heure arrive.

#### Pourquoi une file plutôt qu'une boucle lancée par un cron ?
Avec une file, chaque film est un job indépendant stocké en base, donc un échec ne bloque pas les autres, il est retenté tout seul et rien n'est perdu si le worker redémarre, alors qu'une boucle s'arrête au premier plantage et que la crontab n'est pas versionnée avec le code.

