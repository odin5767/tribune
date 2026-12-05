# Tribune d'honneur — instructions pour Claude Code

Jeu de gestion façon Football Manager, **du point de vue du président** d'un club fictif
du football français (Ligue 3 → Ligue 2 → Ligue 1, saison 2026-27 et suivantes).
Le joueur ne fait pas la compo : il gère finances, stade, sponsors, entraîneur, mercato,
supporters, actionnaires, DNCG.

## Règles de travail
- Toujours répondre et écrire les textes du jeu **en français**.
- Le réalisme prime : chiffres, formats de compétition, économie proches du football français réel.
- Avancer par **petites étapes** : une fonctionnalité → `npm test` → `npm run balance` → commit.
- Ne jamais casser les sauvegardes existantes : toute modification de la structure de `G`
  passe par `migrate()` (dans core.js) avec un test de chargement d'une ancienne sauvegarde.
- Ne pas ajouter de dépendance sans le dire et expliquer pourquoi.
- Après une modification de l'équilibre (moteur, économie, IA), lancer `npm run balance -- 50`
  et montrer le tableau avant/après.

## Commandes
- `npm run setup` : installe les outils (une seule fois)
- `npm run build` : assemble `dist/index.html` (le jeu jouable, à ouvrir dans le navigateur)
- `npm test` : test rapide (5 matchs joués en direct) puis test des sauvegardes (chaque fichier de
  `tests/saves/` est chargé, migré et joué 3 matchs) ; échoue s'il y a une erreur JavaScript
- `node scripts/make-save.mjs <nom> [journée]` : gèle une sauvegarde dans `tests/saves/`.
  À lancer **avant** de modifier la structure de `G` (ex. `v4-ligue3-j10` existe déjà)
- `npm run balance -- 30` : simule 30 saisons et vérifie que niveaux, budgets et effectifs restent réalistes

## Architecture actuelle (src/legacy)
Code JavaScript assemblé dans un seul bloc, dans cet ordre (chaque fichier utilise les précédents) :
- `head.html` + `extra.css` : page et styles
- `core.js` : constantes (DIV = tableau des divisions, LVL = niveau moyen par division),
  création de joueurs et de clubs, valeur et salaire, `bestXI`, mercato IA (`aiWindow`), `migrate()`
- `visuals.js` : blasons, maillots, portraits, graphiques (SVG générés)
- `engine.js` : moteur de match minute par minute (`engine(A,B,hb)`, `oppSide`), uniquement pour nos matchs
- `sim.js` : calendrier et boucle `advance()`, `ourMatch()`, `play()` (modèle rapide des matchs IA),
  coupes, Europe, barrages
- `season.js` : fin de saison (`seasonEnd`), vieillissement (`ageP`), IA hors saison (`aiRoll`, `aiFill`),
  National 2
- `events.js` : dossiers du président (`E`, `genEvents`, `choose`)
- `ui.js` : tous les écrans, le match en direct, gestion des clics

État unique : l'objet global `G` (sauvé en JSON dans localStorage, clés `tribune-slot-1..3`).

## Formats de compétition (à respecter)
- Ligue 3 (18 clubs) : 2 montées directes, 3e à 6e en playoffs, le vainqueur affronte le 16e de L2, 3 descentes en National 2
- Ligue 2 (18 clubs) : 2 montées directes, playoffs 3e-5e, le vainqueur affronte le 16e de L1
- Ligue 1 (18 clubs) : 16e en barrage, 17e et 18e descendent

## Repères de réalisme (vérifiés par le banc d'équilibrage)
- Match : environ 2,5 buts par match, 10 tirs par équipe, environ 43 % de victoires à domicile à niveau égal
- Niveau moyen du onze : L3 ≈ 55-60, L2 ≈ 63-68, L1 ≈ 74-78
- Budgets moyens : L3 ≈ 3-7 M€, L2 ≈ 15-30 M€, L1 ≈ 90-160 M€
- Effectifs des clubs IA : 21-25 joueurs

## Feuille de route
Voir `docs/FEUILLE_DE_ROUTE.md`. Étape en cours : **étape 2**.
