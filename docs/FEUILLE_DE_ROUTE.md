# Feuille de route

Chaque étape se termine par : `npm test` vert, `npm run balance` vert, un commit Git.

## Étape 1 — Prise en main (sans rien changer au jeu)
- [x] `npm run setup`, puis `npm test` et `npm run balance` verts
- [x] Premier commit Git : « Version 0.5 importée depuis claude.ai »
- [x] Ajouter un test de sauvegarde : charger une ancienne partie (fichier JSON dans `tests/saves/`) et vérifier qu'elle se joue

## Étape 2 — Passage à TypeScript + Vite (même jeu, meilleure structure)
- [x] Créer `src/` en TypeScript : `types.ts` (Player, Club, GameState, MatchEvent…)
- [ ] Déplacer la logique pure (sans affichage) : `engine/`, `world/`, `economy/`, `season/`, `events/`
  - [x] `world/players.ts` (postes, attributs, valeur, salaire) et `world/lineup.ts` (composition, styles)
  - [x] `engine/` : moteur de match (`engine`, `oppSide`)
  - [ ] `world/` : clubs, monde, mercato IA ; `economy/`, `season/`, `events/`
- [ ] Données dans des fichiers JSON : `data/divisions.json`, `data/events.json`, noms de clubs, sponsors
- [ ] Tests unitaires avec Vitest sur le moteur de match et l'économie (Vitest en place : 36 tests ; moteur fait, économie à venir)
- [ ] Le banc d'équilibrage tourne directement en Node, sans navigateur (beaucoup plus rapide : 500 saisons en quelques secondes)
- [ ] L'ancienne version `src/legacy` reste jusqu'à ce que la nouvelle fasse exactement pareil

## Étape 3 — Interface moderne
- [ ] Svelte (ou Preact) : un composant par écran, l'interface n'écrit jamais directement dans l'état
- [ ] Actions nommées (`signerSponsor`, `vendreJoueur`, `jouerJournee`…) : seul chemin pour modifier la partie
- [ ] Sauvegardes dans IndexedDB + export/import en fichier

## Étape 4 — Application installable et mise en ligne
- [ ] PWA : installable sur téléphone, fonctionne hors ligne
- [ ] Publication automatique sur GitHub Pages à chaque version

## Étape 5 — Nouvelles fonctionnalités
- [ ] Consignes à l'entraîneur avant les gros matchs (prudence, pressing, rotation)
- [ ] Mercato de l'IA plus agressif : offres pour nos meilleurs joueurs, surenchères
- [ ] Contrats détaillés : primes, clauses libératoires, intéressement
- [ ] Budgets de Ligue 1 : légère inflation résiduelle à corriger (≈ +2 M€ par saison)
- [ ] Historique et statistiques sur 50 saisons, palmarès des clubs IA
