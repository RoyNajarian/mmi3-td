# AGENTS.md

## Projet
- AdonisJS 7 (TypeScript), Lucid ORM, SQLite (better-sqlite3, fichier `tmp/db.sqlite3`), Inertia + React dans `inertia/`.
- Appels TMDB centralisés dans `app/services/tmdb_service.ts`.
- Jobs de file dans `app/jobs/`, planifications dans `start/scheduler.ts`.
- Imports via les alias `#` déclarés dans `package.json` (`#models/*`, `#jobs/*`…), pas de chemins relatifs.

## Commandes
- Serveur : `npm run dev`
- Worker : `node ace queue:work --queue=tmdb,mails`
- Migrations : `node ace migration:run`
- Vérification des types : `npm run typecheck`

## Contraintes
- Tout traitement en arrière-plan passe par `@adonisjs/queue` (driver database). Interdits : cron système, node-cron, setInterval, traitement long pendant une requête HTTP.
- Files : `tmdb` pour les jobs TMDB, `mails` pour les emails.
- Toute planification précise `.timezone('Europe/Paris')`.
- Syntaxe AdonisJS v7 uniquement. En cas de doute, docs.adonisjs.com, pas la v5 ou v6.

## Conventions
- Fichiers en snake_case, classes en PascalCase.
- Commentaires en français.
- Commits au format Conventional Commits en anglais : `feat(queue): ...`, comme l'historique du projet.

## Interdits
- Ne jamais lire, afficher ni commiter `.env`.
- Ne jamais modifier `database/schema.ts` : il est régénéré par Lucid. Les tables de la file en sont exclues via `schemaGeneration.excludeTables` dans `config/database.ts`.
- Ne jamais modifier une migration déjà jouée : créer une nouvelle migration.
- Ne pas rédiger le `README.md` : je l'écris moi-même.