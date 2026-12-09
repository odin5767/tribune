# Tribune d'honneur

Jeu de gestion de football du point de vue du président de club.

## Démarrer
```
npm run setup      # une seule fois : installe Playwright et Chromium
npm run build      # crée dist/index.html : double-clique dessus pour jouer
                   # (servi sur un site, le jeu s'installe sur téléphone et marche hors ligne)
npm test           # vérifie que le jeu se lance et joue 5 matchs sans erreur
npm run balance    # simule 30 saisons et vérifie l'équilibre du monde
```

## Organisation
- `src/legacy/` : le code actuel du jeu (venu de claude.ai), découpé en modules
- `scripts/` : assemblage et banc d'équilibrage
- `tests/` : tests automatiques
- `docs/FEUILLE_DE_ROUTE.md` : les prochaines étapes
- `CLAUDE.md` : les règles que Claude Code lit à chaque session
