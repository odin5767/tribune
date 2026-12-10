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
  passe par `migrate()` (dans src/season/newgame.ts) avec un test de chargement d'une ancienne sauvegarde.
- Ne pas ajouter de dépendance sans le dire et expliquer pourquoi.
- Après une modification de l'équilibre (moteur, économie, IA), lancer
  `npm run balance -- 50 --jobs 8 --seed 100` avant ET après (mêmes graines) et montrer les deux tableaux.
- Après une optimisation ou un nettoyage censé ne rien changer au jeu : `npm run fingerprint` avant et
  après doit donner exactement les mêmes empreintes.

## Commandes
- `npm run setup` : installe les outils (une seule fois)
- `npm run build` : vide `dist/` puis assemble `dist/index.html` (le jeu jouable, à ouvrir dans le navigateur), `dist/test.html`
  (version de test) et l'application installable (`src/pwa/` : manifeste, icônes, `sw.js` marqué de l'empreinte de la page)
- `npm test` : vérification des types (`tsc`), tests unitaires (Vitest), puis test rapide (5 matchs
  joués en direct) et test des sauvegardes (chaque fichier de `tests/saves/` est chargé, migré et
  joué 3 matchs), test de l'écran de création (`tests/creation.mjs` : réglages cliqués dans le vrai navigateur, repris
  dans la partie), test de l'application installable (`tests/pwa.mjs` : servie en http, manifeste, service worker, jeu hors ligne),
  test des onglets Svelte (`tests/onglets.mjs` : une saison jouée, graine fixée, plus des situations forcées et
  les boutons cliqués ; à chaque étape le HTML de chaque onglet Svelte doit être celui de son ancienne fonction, `bureau()`,
  `finances()`…, et le cadre celui de `cadreRef()`, anciens écrans gardés dans `tests/ref/ui-screens.js`) ; échoue s'il y a une erreur
- `npm run test:unit` : seulement les tests unitaires (≈ 1 min : les tests d'économie et de saison font d'abord
  jouer des parties au bot ; outil commun `tests/unit/game.ts`) ; `npm run typecheck` : seulement les types
- `node scripts/make-save.mjs <nom> [journée]` : gèle une sauvegarde dans `tests/saves/`.
  À lancer **avant** de modifier la structure de `G` (ex. `v4-ligue3-j10` existe déjà)
- `npm run balance -- 30` : simule 30 saisons **dans Node, sans navigateur** (≈ 0,15 s par saison) et vérifie
  que niveaux, budgets et effectifs restent réalistes. Le jeu assemblé (portage TypeScript + `bridge.js`,
  comme dans le navigateur) tourne dans `node:vm` et `scripts/bot.js` prend les mêmes décisions que le bot du navigateur. Chaque saison du monde est
  mesurée, y compris celles où notre club est en National 2.
  - `--seed N` rejoue exactement la même simulation (la graine est affichée à chaque lancement).
  - Les offres des clubs IA pour nos joueurs (réglage `G.opt.offres`, actif dans le jeu) sont actives dans le banc ;
    `--sans-offres` rejoue le banc de l'original. Les empreintes (`npm run fingerprint`) jouent toujours sans.
  - `--jobs 8` : 8 mondes indépendants en parallèle (graines consécutives), un résumé par monde et la
    moyenne (8 × 50 saisons ≈ 25 s). Un monde simulé en parallèle est identique au même monde seul.
  - Une seule partie est bruitée (budget moyen de L1 : 85 à 150 M€ selon la graine) : pour comparer
    avant/après, toujours utiliser `--jobs 8` avec la même `--seed`.
  - Avec `--jobs` 4 ou plus, le budget moyen des mondes doit rester dans les repères de réalisme ci-dessous (sinon échec) ;
    la tendance des budgets (% par saison) est affichée pour information.
- `npm run fingerprint -- 15 1,2,3` : empreinte exacte de l'état de la partie après 15 saisons pour
  chaque graine ; sert à prouver qu'une optimisation ne change rien au jeu. L'empreinte est « canonique » (clés triées).
  La partie est jouée par le portage TypeScript (`src/season/bot.ts`) ; avec `--built`, par le jeu assemblé pour le
  navigateur (portage + `bridge.js`). Les deux modes doivent donner les mêmes empreintes, celles de l'ancien code
  (graine 1 : 7a1e86c9adb775ec, 2 : 93d6156754013932, 3 : 5bca9834fce97726).
- `npm run balance:browser -- 30` : l'ancien banc, qui clique dans le vrai jeu (lent ; ne mesure pas
  les saisons de National 2)
- Node ≥ 23.6 requis (exécution directe des fichiers `.ts`)

## Application installable et mise en ligne (étape 4)
- `src/pwa/` : `manifest.webmanifest`, `icon.svg` (source ; PNG tirés par `node scripts/icons.mjs`, à relancer si l'icône change),
  `sw.js` (service worker : page réseau d'abord, le reste depuis le cache ; `__VERSION__` remplacé à la construction : un cache par
  version). Inscrit seulement en http(s) ; les parties restent dans IndexedDB.
- `.github/workflows/pages.yml` : à chaque envoi sur `main` (dépôt https://github.com/odin5767/tribune), chaque test de `npm test`
  dans sa propre étape (en cas d'échec, ses lignes d'erreur en annotation), puis publication du jeu seul sur
  https://odin5767.github.io/tribune/. Un fichier
  ajouté à `src/pwa` doit aussi être ajouté à `PWA_FILES` (build.mjs), à la liste de `sw.js` et à la copie du workflow.

## Architecture du jeu (dist/index.html)
`scripts/build.mjs` assemble un seul fichier, dans cet ordre :
- `head.html` + `extra.css` (src/legacy) : page et styles
- les données `data/*.json` (constantes globales, `scripts/data.mjs`)
- **le portage TypeScript** (`src/browser.ts` et tout ce qu'il importe), traduit par TypeScript lui-même et assemblé par
  `scripts/bundle.mjs` (aucun outil de plus) dans la variable globale `T`
- **l'interface Svelte** (`src/ui/main.ts` et ses composants `.svelte`), compilée par `svelte/compiler` et assemblée par
  rolldown (`scripts/svelte.mjs`) dans la variable globale `SV` (dépendances de développement : `svelte`, `rolldown`)
- `src/legacy/bridge.js` : la jonction. L'interface appelle toujours les anciens noms sans état (`advance()`, `log(t)`,
  `startNeg(cid,id)`…) ; chacun appelle la fonction du portage avec `G` (`T.advance(G, DB)`…). On y trouve aussi l'état
  de l'interface (`G`, `neg`, `setup`, `DB`…), la sauvegarde et la lecture du fichier CSV de vrais joueurs.
- `src/legacy/visuals.js` : blasons, maillots, portraits, graphiques (SVG générés)
- `src/ui/` (Svelte, étape 3, écran par écran) : `App.svelte` possède `#app` ; sans partie, `Creation.svelte` (écran de
  création) ; sinon le cadre : `Entete.svelte`, `Menu.svelte` (geste `goTab`), `Jauges.svelte` (jauges, avertissements),
  `ClassementCourt.svelte` (colonne de droite) et l'onglet ; `Live.svelte` (match en direct : sa minute, sa vitesse et le flash
  des buts sont son état, geste `matchSuivant`), `Fiche.svelte` (fiche d'un joueur ; gestes `renew`, `imposerTitulaire`,
  `listeTransferts`, `negotiate`, `fermerFiche`), `Nego.svelte` (négociation ; gestes `offreClub`, `offreJoueur`, `dureeContrat`,
  `paiementEchelonne`, `fermerNegociation`) ; `Interet.svelte` (intérêt du joueur) sert aux deux ; `FicheClub.svelte` (fiche d'un
  club ; gestes `openSheet`, `fermerClub`), `Comparaison.svelte` (deux joueurs ; geste `fermerComparaison`),
  `Modale.svelte` (tutoriel, célébration, objectif et abonnements, bilan de fin de saison et appel DNCG, National 2, fin de mandat ;
  gestes `finirTuto`, `fermerCelebration`, `annoncerObjectif`, `lancerAbonnements`, `nouvelleSaison`, `faireAppel`, `saisonNationale2`,
  `recommencer`). Tout l'affichage est en Svelte. Les anciens écrans (`bureau()`, `modalHTML()`, `sheetHTML()`, le cadre `cadreRef()`…)
  ont quitté le jeu : figés dans `tests/ref/ui-screens.js`, assemblé seulement dans `dist/test.html` (après ui.js), ils restent la
  référence de `tests/onglets.mjs`. Ce que l'ancien cadre créait au premier affichage
  (sponsors, stade, play-offs journée par journée, personnages) l'est par `completer()` (src/season/newgame.ts), appelé par
  l'interface après une nouvelle partie et au chargement (pas par `newGame` ni `migrate` : le banc reste celui de l'original). App.svelte affiche
  l'onglet ouvert (`Bureau.svelte`,
  `Finances.svelte`, `Effectif.svelte` pour l'onglet `club`, `Mercato.svelte`, `Stade.svelte`, `Sponsors.svelte`, `Tactique.svelte`, `Identite.svelte`, `Recherche.svelte`, `Recrutement.svelte` pour l'onglet `scout`, `Academie.svelte` pour l'onglet `acad`, `Infirmerie.svelte` pour l'onglet `med`, `Competitions.svelte` pour l'onglet `classement`, `Clubs.svelte`, `Actualite.svelte` pour l'onglet `monde`, `Personnages.svelte` pour l'onglet `perso`, `Histoire.svelte`, `Sauvegardes.svelte` pour l'onglet `saves`).
  et les fenêtres que `shell()` (ui.js) dit d'afficher. Modifier un écran : changer le composant et, si le changement est voulu,
  l'ancienne fonction de `tests/ref/ui-screens.js` (sinon le test signale la différence). `render()` appelle `SV.draw` : `ui.ver` augmente (`state.svelte.js`) et l'affichage est redessiné tout de
  suite (`flushSync`). La partie et `setup` restent des objets ordinaires : un composant relit l'état à chaque `ui.ver`
  (`$derived.by(() => { ui.ver; … })`) et **copie** les objets de la partie qu'il garde (`{ ...G.last }`) : un objet
  modifié sur place garde la même identité, Svelte ne verrait pas le changement (`{@const x = G.last}` resterait figé).
  **Un affichage ne modifie jamais la partie** (vérifié par `tests/onglets.mjs`) : ce qui manque à une vieille sauvegarde
  se complète dans `migrate()`, pas au premier affichage.
  Les composants reçoivent de ui.js l'objet `UI` (type `Ctx` de `src/ui/main.ts`) : état en lecture, actions `A`,
  gestes de l'interface (emplacement, base, lancement ; objet `UIA` de ui.js : Bureau `go`, `choose`, `nextDossier`, `setLive`,
  `goTab` ; Finances `emprunter`, `rembourser`, `augmenterCapital`, `fixerPrix` ; Effectif `openSheet`,
  `setFlt`, `renew`, `lend`, `release`, `proposeCoaches`, `hireCoach` ; Mercato `setMflt`, `negotiate` ; Stade `lancerChantier`, `agrandirTribune`, `couvrirTribune`, `racheterStade` ; Sponsors `signerSponsor`, `mettreEnConcurrence` ; Identité `choisirBlason`, `choisirCouleurs`, `changerDevise` ; Recherche `setSrch`, `sortBy`, `pageBy`, `toggleCmp`, `openCmp`, `clearCmp` ; Recrutement `proposerRecruteurs`, `embaucherRecruteur`, `renvoyerRecruteur`, `envoyerRecruteur`, `negocierRapport`, `retirerRapport` ; Académie `signerJeune`, `libererJeune` ; Infirmerie `ameliorerMedical`, `envoyerSpecialiste` ; Compétitions `setLtab` ; Clubs `openClub` ; Histoire `rendreHommage` ; Sauvegardes `chargerEmplacement`, `copierVers`, `supprimerEmplacement`, `exporterCode`, `telechargerPartie`, `copierCode`, `importerCode`, `importerFichier`, `nouvellePartie` ; fenêtres : voir plus haut). Aides de l'ancien code : `ctx.F` (économie),
  `ctx.H` (joueurs, onze, entraîneurs). Chaque composant gère ses clics : ui.js n'écoute plus aucun clic (les `data-…` restent pour les tests ;
  `tests/unit/actions.test.ts` traduit chaque ancien clic en son geste et compare au gestionnaire d'origine).
- `src/legacy/ui.js` : l'état de l'écran, les gestes (`UIA`), l'objet `UI` donné aux composants, les fenêtres à afficher (`shell()`) et
  quelques aides d'affichage (libellés du calendrier, alertes). Un geste qui modifie la partie appelle
  une **action nommée** de `src/actions.ts` (via l'objet `A` de bridge.js : `A.signerSponsor(k, id)`, `A.emprunter()`…),
  puis `act()` (bornes, sauvegarde, affichage). ui.js n'écrit directement que l'état de l'écran (onglet, fiche, tri,
  négociation affichée), la lecture du fichier CSV et le choix de l'emplacement de sauvegarde. Avant la partie, l'écran de
  création (Svelte) modifie le paramétrage `setup` par ses propres actions (`A.choisirProfil(i)`…, qui reçoivent `setup`).

**La logique du jeu se modifie dans `src/` (TypeScript).** L'ancienne logique (`core.js`, `engine.js`, `sim.js`, `season.js`,
`events.js`) a été retirée ; ses résultats restent la référence des tests sous forme d'empreintes (voir plus bas). Une fonction
ajoutée au portage et utilisée par l'interface passe par `bridge.js` ; `tests/unit/bridge.test.ts` vérifie le jeu assemblé
(appels de l'interface et parties complètes) ; `tests/unit/actions.test.ts` les boutons (clics simulés sur des parties réelles).

## Données du jeu (data/*.json)
Les tableaux de référence sont dans `data/*.json`, **source unique** partagée par le jeu et le TypeScript :
`divisions.json` (DIV, LVL), `competitions.json` (coupes, Europe), `noms.json` (prénoms, noms, villes,
clubs européens), `football.json` (postes, systèmes, styles, attributs, profils d'entraîneur),
`club.json` (profils, couleurs, régions, médias, blessures, personnages des dossiers `NPCD`), `sponsors.json`, `stade.json`,
`villes.json` (vraies villes de la création : `src/world/villes.ts`, public potentiel `G.club.pub`, région, rival voisin ; une ville
inventée ne change rien, `setup.v` absent).
- Chaque clé de premier niveau devient une constante JavaScript placée en tête du jeu
  (`scripts/data.mjs`, utilisé par `build.mjs` et par le banc Node) ; les clés commençant par `_` sont des commentaires.
- Pour changer un chiffre : modifier le JSON, puis `npm test` (les tests de `tests/unit/data.test.ts`
  vérifient la cohérence : 11 cases par système, proportions à 100 %, postes existants…).
  Changer une valeur modifie l'équilibre : banc avant/après obligatoire.
- Les dossiers du président (`E` dans events.js) ne sont pas encore en JSON : leurs choix sont des fonctions.

État unique : l'objet global `G`, sauvé en JSON dans **IndexedDB** (base `tribune`, magasin `kv`, clés `tribune-slot-1..3`,
`tribune-cur`, `tribune-db`). bridge.js en garde une copie en mémoire (`kvGet`/`kvSet`, lecture synchrone) ; `storeInit()` la
remplit au démarrage (puis le premier écran s'affiche) et recopie une fois les anciennes parties de localStorage.
Les scripts de navigateur (smoke, saves, make-save, balance:browser) vident les deux stockages et attendent le premier écran.

## Portage TypeScript (src/, étape 2)
Le jeu tourne sur le portage TypeScript, un portage **fidèle** de l'ancien code :
- `src/types.ts` : Player, Club, Coach, XISlot, MatchEvent, GameState (noms courts du JSON sauvegardé)
- `src/util/random.ts` : hasard **injectable** (`setRandom`), R, RI, pick, shuffle, hsh, srng
- `src/data/football.ts` : référentiel (divisions, postes, systèmes, styles, noms)
- `src/world/players.ts` : postes (`rl`, `fit`), attributs, valeur, salaire, création de joueurs
- `src/world/lineup.ts` : `bestXI`, `styleFit`, `chooseForm`, `chooseSty`, `clubStr`
- `src/data/economy.ts` : sponsors, équipements, licence, staff médical, charges sociales (`CH` = 1,42)
- `src/economy/stadium.ts` : niveaux d'équipement, coûts, licence, loyer, entretien (`lv`, `costOf`, `licOK`, `infUpkeep`…)
- `src/economy/sponsors.ts` : offres et contrats de sponsors (`spOffer`, `spInit`, `spSeason`, `spTotal`…)
- `src/economy/finances.ts` : salaires, affluence, billetterie (`gateOf`), abonnements, bilan d'une journée
  (`weekFin`), produits prévus et DNCG (`dncgReview`). Chaque fonction reçoit l'état `g` en premier paramètre.
- `src/world/clubs.ts` : création des clubs IA (`genClub`, `newName`)
- `src/season/standings.ts` : classements (`rec`, `table`)
- `src/season/offseason.ts` : intersaison du monde : vieillissement (`ageP`), effectifs et budgets des clubs IA
  (`aiFill`, `aiRoll`), montées et descentes (`worldMoves`).
- `src/season/seasonEnd.ts` : fin de saison de notre club (`seasonEnd` : bilan, objectif, trophées, montée,
  descente, repêchage, DNCG ; `ourRoll` : intersaison de notre effectif et de l'académie).
  `n2Season` : notre saison en National 2, jouée d'un coup.
- `src/season/newgame.ts` : nouvelle partie (`newGame(setup, db)` renvoie l'état ; `Setup`, `DEFAULT_SETUP`), monde
  (`buildWorld`), calendrier (`buildCal`), début de saison (`startSeason`), sauvegardes anciennes (`migrate`).
  La lecture du fichier CSV (`buildDB`) reste dans l'interface.
- `src/season/fastmatch.ts` : modèle rapide des matchs IA (`pois`, `play`, `aiM`), tirs au but (`pens`), calendrier (`rr`)
- `src/season/playoffs.ts` : play-offs et barrages simulés (`duel`, `playoffs`), saison du monde sans nous (`worldFast`).
  Et les play-offs joués journée par journée pendant notre saison (`poInit`, `poMatches`, `poInvolved`, `playPO`).
- `src/season/matchday.ts` : une journée de notre saison : notre match au moteur (`ourMatch` : notes, fatigue, blessures,
  cartons, recette, humeur), `playLeague`, `intlBreak`, `playCup`, `playEu`, `nextEntry`, `nextOpp`, `injure`.
  Les matchs à montrer en direct vont dans `liveQ` (exporté par le module).
- `src/season/consignes.ts` : consignes du président à l'entraîneur avant un gros match (`grosMatch` ; effets dans `CONS`,
  data/football.json, appliqués par `ourMatch` et le moteur ; `G.cons` facultatif, pour une étape du calendrier).
- `src/season/advance.ts` : le bouton « Continuer » (`advance(g, db)` : réserve, récupération, la journée, étapes sautées,
  mercato d'hiver, démission de l'entraîneur, révocation, nouveaux dossiers), sans sauvegarde ni affichage.
  `src/season/bot.ts` : le bot du banc en TypeScript (`botGame`, `botStep`) ; il joue des parties entières avec le portage seul,
  identiques à l'original clic par clic (`tests/unit/advance.test.ts`).
- `src/actions.ts` : les actions nommées, seul chemin des boutons pour modifier la partie : « Continuer » (`continuer`), identité,
  sponsors, dossiers, objectif, abonnements, appel DNCG, entraîneurs (`engagerEntraineur`…), effectif, recruteurs, académie, staff
  médical, emprunts, capital, chantiers, stade ; la négociation affichée (`ouvrirNegociation`, `offreAuClub`, `offreAuJoueur`, durée,
  paiement échelonné) et les 9 de l'écran de création de partie (sur `Setup`). Après chaque action, ui.js appelle `act()` : `act` du
  portage (joueur imposé parti, jauges bornées), sauvegarde et affichage. Tests : `actions.test.ts` (clics contre les gestionnaires
  d'origine) et `actions-jeu.test.ts`.
- `src/world/scouting.ts` : recruteurs (`genScout`) et leurs rapports (`scoutFind`) ;
  `src/economy/projects.ts` : chantiers (`projLabel`, `applyProj`).
- `src/world/transfers.ts` : mercato des clubs IA (`aiWindow`), `findP`, `removeP`, `buyerFor`, vente d'un de nos
  joueurs (`transferOut`), salaire demandé (`demand`).
- `src/world/negotiation.ts` : mercato de notre club : intérêt du joueur (`interest`, `playTime`, `myRank`), prix plancher
  (`floorFee`, `askFee`), négociation (`startNeg` renvoie l'état `Neg` au lieu de la variable globale `neg`, `negClub`,
  `negPlayer`), prêts (`loanOut`, `loanedOut`).
- `src/world/market.ts` : offres du marché (`refreshMarket`), base de vrais joueurs (`Db`, `dbToP`, `mapRole`) : l'original la
  lit dans la variable globale `DB`, le portage la reçoit en paramètre (`refreshMarket`, `scoutFind`, `playLeague`).
- `src/world/ourclub.ts` : vie du club (`log`, `own`, `genKid`, `leaveClub`, `setRec`, `celebrate`, `clubName`, `esc`)
  et force de notre club (`xi`, `xiAvg`, `str`, `worstStarter`, `setForm`, `cSty`, `intl`) ; aides des dossiers
  (`win` mercato ouvert, `top`, `S`, `xiIds`, `kidRange`, `signKid`).
- `src/world/coach.ts` : entraîneurs (`genCoach`, `interim`, `fire`, `hire`).
- `src/events/dossiers.ts` : les 38 dossiers du président (`E` : poids, expéditeur, texte, choix), `genEvents`, `choose`,
  `clampAll` et `act` (versions de ui.js : elles bornent aussi le moral des joueurs), `renewTerms`.
  Les négociations ouvertes par un choix passent par `onNeg` (à brancher sur `startNeg`).
  `src/events/npc.ts` : personnages (`npcInit`, `rel`, `nm`, `memTxt`, `relLbl`).
- `src/engine/match.ts` : moteur de match (`engine`, `oppSide`, `pseudoXI`) et ses tables (`EMOD`, `EMU`…).
  `oppSide(opp, oppS, clubs, myName)` reçoit `G.clubs` et `G.club.name` au lieu de lire `G`.
- Fonctions pures : pas de `G` global, l'état utile est passé en paramètre (ex. `forced` dans `bestXI`).

Tests d'équivalence : avant son retrait, l'ancien code a été lancé sur chaque situation des tests (graine fixée) et
l'empreinte de chaque résultat est gardée dans `tests/unit/__snapshots__/` (`gold(x)` de `tests/unit/gold.ts`, SHA-256 du JSON
aux clés triées, sans `saved`). Les tests lancent le portage dans la même situation, avec la même graine, et exigent la même
empreinte. Les situations viennent de parties réelles jouées par le bot (`tests/unit/game.ts` : `snapshots`, `run`, `jouer`) ;
`tests/unit/espion.ts` photographie la partie juste avant un appel (ex. `seasonEnd`, via `vi.mock` : seuls les appels venant
d'un autre module sont vus). Ne pas renommer un `describe`/`it` de ces tests ni changer l'ordre de leurs `gold` : l'empreinte
est rangée sous ce nom et ce rang. Une empreinte manquante échoue en CI (`CI=1`) ; en local, Vitest l'écrirait : vérifier
qu'aucune n'est écrite (« Snapshots … written ») sauf pour un test nouveau.
Règle : tout changement voulu du jeu qui modifie ces résultats rend les empreintes caduques : les réécrire
(`npx vitest run <fichier> --update`) seulement si le changement est voulu, et le dire. Les tests doivent échouer si l'on
fausse volontairement une constante (vérifié : `CH` à 1,43 → 14 échecs).

## Postes, systèmes et styles
- 12 postes (`ROLES`, data/football.json) : GB, DC, DG, DD, MDC, MC, MOC, MG, MD, AG, AD, BU. Chaque joueur a un poste naturel `p.ro`, parfois un poste secondaire `p.r2` ; `p.pos` reste la ligne (G/D/M/A).
- `fit(p, poste)` donne l'adéquation (1 = naturel, 0,95 = secondaire, ~0,75-0,9 = poste voisin). Hors poste, la note baisse de (1 − fit) × 35.
- 8 systèmes (`FS`), chacun défini case par case. `bestXI` affecte les joueurs aux cases.
- 6 styles de jeu (`STYL`) portés par l'entraîneur : possession, pressing, contre-attaque, ailes, jeu direct, bloc bas. `styleFit` mesure l'adéquation de l'effectif ; `EMOD` (engine.js) traduit le style dans le moteur.

## Mercato
- `interest(p, cid)` : intérêt du joueur (division, temps de jeu, standing, Europe, rival, âge). En dessous de 20, il refuse de discuter.
- `floorFee` : prix plancher caché du club vendeur ; contre-offre si l'offre est à moins de 15 % du plancher ; les joueurs clés peuvent être « non transférables ».
- `aiBids` (transfers.ts) : offres des clubs IA pour nos joueurs pendant le mercato (réglage `G.opt.offres`, posé par `completer()`),
  dossier `offreIA` (vendre, demander plus face à un prix maximum caché, refuser).
- Contrats détaillés (`p.k`, facultatif) : part variable payée en primes de match, clause de descente, prime de montée,
  clause libératoire (`leverClauses`), intéressement à la revente (`k.rv` dû à l'ancien club ; `G.sellon` pour nos ventes).
  Choisis dans la négociation (`clauseContrat`, `fixeK`, `clauses` dans negotiation.ts). Le bot n'en signe pas.

## Palmarès
- `src/season/palmares.ts` : `G.wh` (champions des trois divisions et Coupe de France, saison par saison ; réglage `G.opt.hist`
  posé par `completer()`), `titres`, `titresTxt` (fiche d'un club), `histoireVue` (onglet Histoire).

## Présidence vivante (étape 6)
- `src/events/presse.ts` : conférences de presse (réglage `G.opt.presse`, posé par `completer()` ; actif dans le banc comme les
  offres) avant un gros match (`grosMatch`, une par étape : `G.pci`) et après trois défaites (`G.pcw`, au plus une toutes les
  8 étapes) : deux questions, chacune un dossier `conf` (`QUESTIONS` : obj, derby, crise, coach, merc, prix, vest). Promesses
  (`G.prom` : victoire, garder l'entraîneur, recruter) vérifiées par `promesses()` dans `advance`.
- `src/events/assemblee.ts` : assemblée générale (réglage `G.opt.ag`) appelée par `seasonEnd` : vote sur la gestion (`G.agl` votes
  perdus de suite, révocation au deuxième), dossier `ag` (dividende, recapitalisation : `G.agp` poids de l'actionnaire principal, projet).
- `src/events/supporters.ts` : groupes de supporters (réglage `G.opt.grp`, humeurs `G.grp` posées par `completer()`) : ultras, familles,
  associations. `grpMatch` après notre match (humeurs, banderoles et fumigènes dans le fil du direct, type d'événement `fan`, grève),
  `grpAmbiance` (avantage du terrain), affluence (`attendance`), `revendications` dans `advance` (dossier `grp`), panneau Tribunes
  de l'onglet Personnages (`tribunesVue`). Le banc active ces trois réglages (`balance-world.ts`) ; `--sans-offres` les ôte.
- `src/season/multiplex.ts` : multiplex de la dernière journée (`playLeague` range `mx` dans le match en direct : classement d'avant,
  résultats, minutes des buts tirées d'un générateur propre, aucun tirage de la partie) ; `multiplexVue(mx, minute)` sert à Live.svelte
  et à l'écran de référence.
- `src/events/deadline.ts` : dernier jour du mercato (réglage `G.opt.dl`) : la veille de la fermeture (`dernierJour`, `G.dlc`), jusqu'à
  trois appels (dossiers `dl`, 11 h 05, 17 h 40, 23 h 52) : joueur bradé par un club aux abois, offre folle pour l'un de nos cinq
  meilleurs, joueur mécontent qui force son départ.

- `src/season/avantMatch.ts` : avant-match du Bureau (`avantMatch` : onze probable, absents, météo `meteo`, affluence attendue
  `attendanceAt(g, opp, kind, 1)`, cotes `cotes`) et résumé du dernier match en images (`resumeHTML` ; réglage `G.opt.res` posé par
  `completer()` : `ourMatch` garde les actions clés dans `G.last.ev`, `actionsCles`). Aucun tirage de la partie.
- `src/season/une.ts` : une du journal local après notre dernier match (Bureau, `uneHTML`) : journal de la ville (`journal`),
  surtitre et titre selon le contexte (derby, coupe, Europe, play-offs, série, leader, score), chapeau, photo dessinée. Pur.
- `src/season/trophees.ts` : trophées de fin de saison (réglage `G.opt.troph` posé par `completer()`), ajoutés au bilan par `seasonEnd` :
  joueur et jeune de la saison du club (note moyenne), équipe type de la division (`equipeType` : 4-3-3, écart du joueur à son club
  plus le classement final) et joueur de l'année. Aucun tirage. Classes CSS préfixées `tf-`.
- `src/events/succes.ts` : succès du président (réglage `G.opt.succ` posé par `completer()`) : 22 objectifs (`SUCCES`) vérifiés par
  `act()` (`verifierSucces`) à partir de l'état (records, trophées, saisons, finances, stade), gardés dans `G.succ` (id → saison),
  annoncés dans le journal ; panneau de l'onglet Histoire (`succesVue`). Aucun tirage.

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
Voir `docs/FEUILLE_DE_ROUTE.md`. Étape 3 (interface en Svelte, actions nommées) terminée ; prochaine : **étape 4** (application installable, mise en ligne). Restes de l’étape 2 : voir la feuille de route.
