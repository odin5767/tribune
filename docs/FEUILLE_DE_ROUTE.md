# Feuille de route

Chaque étape se termine par : `npm test` vert, `npm run balance` vert, un commit Git.

## Étape 1 — Prise en main (sans rien changer au jeu)
- [x] `npm run setup`, puis `npm test` et `npm run balance` verts
- [x] Premier commit Git : « Version 0.5 importée depuis claude.ai »
- [x] Ajouter un test de sauvegarde : charger une ancienne partie (fichier JSON dans `tests/saves/`) et vérifier qu'elle se joue

## Étape 2 — Passage à TypeScript + Vite (même jeu, meilleure structure)
- [x] Créer `src/` en TypeScript : `types.ts` (Player, Club, GameState, MatchEvent…)
- [x] Déplacer la logique pure (sans affichage) : `engine/`, `world/`, `economy/`, `season/`, `events/`, et les boutons de
  l'interface (`src/actions.ts`, voir étape 3)
  - [x] `world/players.ts` (postes, attributs, valeur, salaire) et `world/lineup.ts` (composition, styles)
  - [x] `engine/` : moteur de match (`engine`, `oppSide`)
  - [x] `economy/` : stade, sponsors, salaires, billetterie, bilan d'une journée, DNCG
    (`weekFin` et `gateOf` d'abord extraits de `advance`/`ourMatch` dans l'ancien code, empreintes identiques)
  - [x] `season/` (intersaison du monde) : vieillissement, effectifs et budgets des clubs IA, montées et descentes,
    classements ; `world/clubs.ts` : création des clubs IA
  - [x] `season/` (notre club) : `seasonEnd`, `ourRoll` ; `world/ourclub.ts` (journal, académie, départs, records)
  - [x] `n2Season` (saison en National 2), `worldFast`, play-offs et barrages simulés, matchs rapides IA
  - [x] Calendrier de notre saison : `ourMatch`, championnat, trêve, coupes, Europe, barrages journée par journée (`playPO`),
    recruteurs, chantiers (`season/matchday.ts`)
  - [x] Boucle `advance` (`season/advance.ts`, sans sauvegarde ni affichage) et bot du banc (`season/bot.ts`) : le portage
    joue seul des parties complètes, identiques à l'original (mêmes empreintes, `npm run fingerprint`)
  - [x] Corrigé : les intérêts de la dette étaient appliqués deux fois dans `ourRoll` (+10,25 % par an au lieu de 5 %).
    Banc inchangé (moyennes dans le bruit) ; dette du club endetté après 15 saisons : 4,3-6,1 M€ avant, 2,0-2,7 M€ après
  - [x] `world/transfers.ts` : mercato des clubs IA (`aiWindow`), acheteurs, ventes de nos joueurs
  - [x] `events/` : les 38 dossiers du président, personnages, entraîneurs (`world/coach.ts`)
  - [x] `world/negotiation.ts`, `world/market.ts` : mercato de notre club (intérêt, prix, négociations, prêts, offres du marché,
    base de vrais joueurs)
  - [x] `season/newgame.ts` : nouvelle partie, monde, calendrier, début de saison, migration des sauvegardes
  - [x] Corrigé (original et portage) : avec la base de vrais joueurs, `buildWorld` pouvait mettre 19 clubs dans notre
    division (18 vrais + le nôtre) et un club ne jouait jamais. Les parties déjà créées reviennent à 18 au début de
    la saison suivante (le plus faible s'en va). Banc et empreintes inchangés (le banc n'utilise pas la base)
- [x] Données dans des fichiers JSON : `data/divisions.json`, noms de clubs, sponsors (7 fichiers, source unique pour le jeu et le TypeScript)
  - [ ] `data/events.json` : les dossiers restent du code (`src/events/dossiers.ts`) car leurs choix sont des fonctions ;
    possible plus tard avec des choix décrits par des effets déclaratifs. Les personnages (`NPCD`) sont dans `club.json`.
- [x] Tests unitaires avec Vitest sur le moteur de match et l'économie (60 tests : équivalence avec l'ancien code
  sur des parties réelles, mutations détectées, et règles de bon sens : prix et affluence, jauge, charges, seuils DNCG)
- [x] Le banc d'équilibrage tourne directement en Node, sans navigateur (`npm run balance`, graine reproductible)
  - [x] Plus rapide : `atv` ne calcule que l'attribut demandé, `bestXI` ne recalcule plus `fit` pour chaque
    case (empreintes identiques) ; `--jobs 8` lance 8 mondes en parallèle. 500 saisons ≈ 50 s sur 8 cœurs.
  - [x] Portage plus rapide, résultats identiques (empreintes et banc) : `bestXI` choisit la meilleure paire joueur × case
    tour par tour au lieu de trier toutes les paires, et `chooseForm` calcule une fois l'adéquation de chaque joueur pour
    les 8 systèmes ; dates du journal mises en mémoire. 30 saisons : 7,4 s → 2,3 s ; banc 8 × 50 saisons : 43 s → 24 s.
  - [ ] « Quelques secondes » pour 500 saisons : pas atteint (≈ 0,15 s par saison et par monde). Le temps restant est
    réparti (moteur de match et attributs `atv`, `rl`/`fit`, `aiFill`) : plus de gros morceau évident.
- [x] Le jeu tourne sur le portage : `scripts/bundle.mjs` assemble le TypeScript (sans outil de plus) et
  `src/legacy/bridge.js` le relie à l'interface (ui.js inchangée). Empreintes, banc et parties complètes identiques à l'original
- [x] L'ancienne logique (`core.js`, `engine.js`, `sim.js`, `season.js`, `events.js`) et la copie des anciens gestionnaires
  de clics (`tests/ref/ui-handlers.js`) sont retirées. Leurs résultats sur chaque situation des tests sont gardés en empreintes
  (`tests/unit/gold.ts`, `__snapshots__/`, 16 600 environ) : les tests d'équivalence comparent le portage à ces empreintes.
  Empreintes des parties (`npm run fingerprint`) inchangées
- [x] Corrigé (original et portage) : entre deux saisons (bilan, National 2), l'écran Classement plantait, car le
  classement final contenait des clubs déjà retirés du monde. Leur nom et leur niveau restent dans `G.gone` jusqu'au
  début de la saison suivante (champ facultatif : les anciennes sauvegardes s'affichent avec « — »)

## Étape 3 — Interface moderne
- [x] Svelte : un composant par écran, l'interface n'écrit jamais directement dans l'état
  - [x] Assemblage (`scripts/svelte.mjs` : compilateur Svelte + rolldown, ≈ 67 Ko dans le fichier du jeu), racine
    `src/ui/App.svelte` qui affiche encore les anciens écrans tels quels
  - [x] Écran de création de partie (`src/ui/Creation.svelte`), testé dans le navigateur (`tests/creation.mjs`)
  - [x] Bureau (`src/ui/Bureau.svelte`) et Finances (`src/ui/Finances.svelte`, graphique de trésorerie compris), HTML
    identique aux anciens au fil d'une saison (`tests/onglets.mjs`) ; les anciens `bureau()` et `finances()` restent dans
    ui.js comme référence du test. Seul changement voulu : l'estimation de billetterie suit le curseur du prix
  - [x] Effectif (`src/ui/Effectif.svelte` : joueurs, filtres, prêtés, entraîneur et candidats), même test
  - [x] Mercato (`src/ui/Mercato.svelte` : marché, joueurs libres, filtre, intérêt du joueur, Négocier), même test
  - [x] Stade (`src/ui/Stade.svelte` : tribunes, licence club, chantiers, équipements, propriété), même test
  - [x] Sponsors (`src/ui/Sponsors.svelte` : maillot, contrats, partenaires locaux, offres, concurrence), même test
  - [x] Tactique (`src/ui/Tactique.svelte` : système, style, adéquation, terrain, remplaçants), même test
  - [x] Identité (`src/ui/Identite.svelte` : blason, maillot, couleurs, devise), même test
  - [x] Recherche (`src/ui/Recherche.svelte` : filtres, tri, pages, comparaison, négociation), même test
  - [x] Recrutement (`src/ui/Recrutement.svelte` : recruteurs, zones de mission, candidats, rapports), même test
  - [x] Académie (`src/ui/Academie.svelte` : jeunes par âge, talent estimé, contrat pro, libération), même test
  - [x] Infirmerie (`src/ui/Infirmerie.svelte` : staff médical, blessés, spécialiste, fatigue et rechutes), même test
  - [x] Compétitions (`src/ui/Competitions.svelte` : rang, classements des trois divisions, play-offs, coupes, Europe, palmarès), même test
  - [x] Clubs (`src/ui/Clubs.svelte` : clubs des trois divisions, fiche d'un club), même test
  - [x] Actualité (`src/ui/Actualite.svelte` : nouvelles des transferts, plus gros budgets), même test
  - [x] Personnages (`src/ui/Personnages.svelte` : relations et souvenirs des personnages), même test
  - [x] Histoire (`src/ui/Histoire.svelte` : trophées, records, Panthéon et hommage, meilleurs buteurs, saisons), même test
  - [x] Sauvegardes (`src/ui/Sauvegardes.svelte` : emplacements, export, import, nouvelle partie), même test
  - [x] Le cadre : en-tête, menu, jauges et avertissements, classement de la colonne de droite (`Entete`, `Menu`, `Jauges`,
    `ClassementCourt`), comparés à `shell()` dans le même test. Ce que `shell()` créait au premier affichage (sponsors, stade,
    play-offs journée par journée, personnages) l'est par `completer()`, avant le premier affichage
  - [x] Match en direct (`src/ui/Live.svelte`), comparé minute par minute à l'ancien `liveHTML()` + `liveDraw()` sur une horloge
    simulée (flash des buts, Accélérer, coup de sifflet, match suivant)
  - [x] Fiche joueur (`src/ui/Fiche.svelte` : nos joueurs, ceux des autres clubs, libres ; imposer, liste des transferts,
    prolonger, négocier, fermer), même test
  - [x] Négociation (`src/ui/Nego.svelte`, intérêt du joueur dans `Interet.svelte` : indemnité, salaire, durée, paiement
    échelonné, prolongation, abandonner), même test
  - [x] Fiche club (`src/ui/FicheClub.svelte` : division, rang, budget, effectif, fiche d'un joueur), même test
  - [x] Comparaison (`src/ui/Comparaison.svelte` : deux joueurs, le meilleur en évidence), même test
  - [x] La dernière fenêtre (`src/ui/Modale.svelte` : tutoriel, célébration, objectif, abonnements, bilan, appel DNCG, National 2, fin
    de mandat), même test ; chaque bouton comparé à l'action du jeu (même graine)
  - [x] Ménage : les anciens écrans quittent le jeu (`tests/ref/ui-screens.js`, seulement dans `dist/test.html`, référence du
    test) ; ui.js n'écoute plus aucun clic (« Chercher un autre entraîneur » tirait deux fois les candidats : corrigé, vérifié)
  - [x] Corrigé (original et portage) : afficher un écran modifiait la partie pour les sauvegardes anciennes. Un entraîneur
    sans style (`coach.sty`) le recevait au premier affichage (`cSty()`, tirage au hasard), un joueur sans poste (`ro`) aussi
    (`rl()`, sans hasard ; joueurs étrangers `G.abroad` compris), l'intérêt d'un joueur gardait son ambition (`p.amb` : la
    version d'affichage de `interest` ne la garde plus). `migrate()` fixe le reste au chargement ; `tests/onglets.mjs` vérifie qu'un affichage ne
    change plus rien. Parties nouvelles inchangées (empreintes identiques)
- [x] Actions nommées (`signerSponsor`, `vendreJoueur`, `jouerJournee`…) : seul chemin pour modifier la partie
  - [x] `src/actions.ts` : 38 actions pour les boutons de ui.js (identiques aux gestionnaires d'origine, testées clic par clic)
  - [x] La négociation affichée (`neg` : durée, paiement échelonné, rapport de recruteur)
  - [x] L'écran de création de partie : 9 actions sur le paramétrage `setup` (profil, couleurs, difficulté, blason, nom,
    ville, championnats et club de la base). Restent dans l'interface : lecture du fichier CSV, choix de l'emplacement,
    effacement de la base (stockage et affichage seulement)
  - [x] Les derniers gestes : « Continuer » (`continuer`), « Engager » (`engagerEntraineur`), ouvrir une négociation
    (`ouvrirNegociation`), offres au club et au joueur (`offreAuClub`, `offreAuJoueur`) ; `act()` de ui.js passe par `act` du
    portage. ui.js n'écrit plus dans la partie que pour la remplacer (charger, importer, nouvelle partie)
  - [x] Corrigé : « Engager » un entraîneur ne sauvegardait plus et ne redessinait plus l'écran depuis le portage (l'ancien
    `hire()` le faisait) ; `tests/onglets.mjs` le vérifie
- [x] Sauvegardes dans IndexedDB (plus de limite des ≈ 5 Mo de localStorage) + export/import en fichier
  - au premier lancement, les parties de localStorage sont recopiées dans IndexedDB (marque `tribune-idb`) ;
    sans IndexedDB (navigateur ancien ou refusé), le jeu reste sur localStorage
  - stockage plein ou refusé : message à l’écran, qui invite à télécharger la partie
  - écran Sauvegardes : « Télécharger la partie (.json) », import du fichier ou du code

## Étape 4 — Application installable et mise en ligne
- [x] PWA : installable sur téléphone, fonctionne hors ligne
  - `src/pwa/` : manifeste, icône (`icon.svg`, PNG tirés par `node scripts/icons.mjs`), service worker (`sw.js` : la page
    réseau d'abord, le reste depuis le cache ; un cache par version du jeu, marqué par `scripts/build.mjs`)
  - inscrit seulement sur un vrai site (http, https) : ouvrir `dist/index.html` en fichier marche comme avant
  - `tests/pwa.mjs` (dans `npm test`) : manifeste, icônes, service worker, cache de la version, jeu relancé hors ligne et
    partie sauvegardée ; `dist/` est vidé à chaque construction
- [x] Publication automatique sur GitHub Pages à chaque version : https://odin5767.github.io/tribune/
  - [x] `.github/workflows/pages.yml` : à chaque envoi sur `main`, `npm test` puis publication du jeu seul (sans la version de test)
  - [x] Dépôt https://github.com/odin5767/tribune, Pages réglé sur « GitHub Actions » ; une étape par test, erreurs en annotation

## Étape 5 — Nouvelles fonctionnalités
- [x] Consignes à l'entraîneur avant les gros matchs (prudence, pressing, rotation)
  - gros match (`grosMatch`, src/season/consignes.ts) : derby, choc en haut du classement (adversaire dans les 4 premiers, nous
    dans les 6 premiers), match pour le maintien (les deux dans les 5 derniers), à partir de la 5e journée ; nos play-offs et
    barrages, nos matchs européens, la Coupe de France dès les 8es. Au Bureau, quatre boutons (Aucune, Prudence, Pressing,
    Rotation) ; la consigne (`G.cons`, facultatif) ne vaut que pour ce match (action `donnerConsigne`)
  - effets (`CONS`, data/football.json) : prudence = match fermé, utile contre plus fort (écart de buts −1,03 → −0,68 sur 1 000
    matchs) ; pressing = match ouvert, utile contre plus faible (+1,62 → +1,83), fatigue et risque de blessure ×1,3 après le
    match ; rotation = les 3 titulaires les plus fatigués (hors gardien et joueur imposé) soufflent
  - l'entraîneur perd 4 + ego/10 de confiance si la consigne contredit son style et que le match n'est pas gagné
  - le bot ne donne pas de consigne : empreintes et banc inchangés ; tests : `tests/unit/consignes.test.ts`, `tests/onglets.mjs`
- [x] Mercato de l'IA plus agressif : offres pour nos meilleurs joueurs, surenchères
  - `aiBids` (src/world/transfers.ts) : à chaque date de mercato, une offre au plus, d'autant plus probable et ciblée que nos
    joueurs dépassent le niveau de la division ; acheteurs de notre division ou au-dessus, qui en ont les moyens et dont le joueur
    serait titulaire ; une fois sur trois, un deuxième club surenchérit. Dossier « Offre de transfert » (`offreIA`) : vendre à
    l'un ou l'autre, demander plus (prix maximum caché : accord, dernière offre ou retrait), refuser (le joueur fait la tête si
    le club est d'une division supérieure). Remplace le dossier « Offre pour un titulaire ».
  - réglage `G.opt.offres` : posé par `completer()` (nouvelles parties et anciennes sauvegardes), pas par `newGame` : empreintes
    et tests d'équivalence inchangés ; le banc l'active (`--sans-offres` pour l'ôter). Banc (8 × 50 saisons, graine 100) : monde
    inchangé (moyennes à ±0,6 M€). Notre club (bot, effectif au niveau de la division à +12) : 3,6 à 5,2 offres par saison
- [x] Contrats détaillés : primes, clauses libératoires, intéressement
  - négociation avec le joueur (recrue ou prolongation) : part variable (10 ou 20 % du salaire en primes par match joué,
    chargées), clause de descente (−30 % à la relégation ; +6 % de fixe), prime de montée (30 % du salaire ; fixe −2 à −5 %
    selon l'ambition), clause libératoire (1,8 × la valeur ; fixe −8 %). Le joueur peu intéressé rechigne à la part variable et
    à la clause de descente. Clauses gardées dans `p.k` (facultatif : rien à migrer), affichées sur la fiche.
  - avec le club vendeur : intéressement à la revente (10 ou 20 % de la plus-value, indemnité −6 ou −12 %), reversé quand on
    revend. Dossier « Offre de transfert » : vendre 10 % moins cher contre 20 % de la revente.
  - clause libératoire levée pendant le mercato (`leverClauses`, une fois sur dix par date si un club peut la payer et en ferait
    un titulaire) ; primes de match dans les Finances (`G.sea.prim`). Sans clause, aucun tirage : empreintes et banc inchangés.
- [x] Budgets de Ligue 1 : l'inflation de la version 0.5 (≈ +2 M€ par saison) n'existe plus (vérifié, jeu inchangé)
  - mesuré sur 8 mondes × 100 saisons (graine 100) : la L1 monte de 123 à ≈ 135 M€ pendant les premières décennies (des
    mondes partis bas rejoignent leur équilibre), puis plafonne ; sur les saisons 51 à 100, pentes de −0,7 à +1,1 M€ par
    saison selon le monde, ≈ 0 en moyenne. Le rang structurel des clubs (`bt`, `aiRoll`) et leur budget sont bornés.
  - le banc (`--jobs` 4 ou plus) vérifie maintenant que le budget moyen des mondes reste dans les repères (L3 3-7, L2 15-30,
    L1 90-160 M€) et affiche la tendance de chaque division ; une dérive provoquée exprès (rang +0,01 par saison : L1 à
    164 M€) le fait échouer
- [x] Historique et statistiques sur 50 saisons, palmarès des clubs IA
  - `src/season/palmares.ts` : à chaque fin de saison (la nôtre, ou la saison du monde pendant notre National 2), champions de
    L3, L2 et L1 et vainqueur de la Coupe de France (nous, le club qui nous a battus en finale, sinon un club de L1 ou L2 tiré
    selon sa force avec un générateur propre à la saison : aucun tirage du jeu) dans `G.wh` (facultatif).
  - onglet Histoire : le club en chiffres (saisons par division, meilleure place nationale, affluence moyenne, courbe du
    parcours), palmarès saison par saison, clubs les plus titrés ; fiche d'un club : son palmarès.
  - réglage `G.opt.hist` posé par `completer()` comme les offres : empreintes, banc et tests d'équivalence inchangés. Les
    anciennes sauvegardes commencent leur palmarès à la saison en cours.

## Étape 6 — Présidence vivante
- [x] Conférences de presse (`src/events/presse.ts`, réglage `G.opt.presse`) : avant chaque gros match et après trois
  défaites de suite, deux questions (objectif, derby, crise, entraîneur menacé, mercato, prix des places, vestiaire), trois
  tons de réponse, conférence que l'on peut écourter. Promesses (victoire, garder l'entraîneur, recruter) tenues ou trahies.
  Empreintes inchangées ; banc dans le bruit (budget moyen L1 130,4 → 132,8 M€, graine 100)
- [x] Assemblée générale des actionnaires en fin de saison (`src/events/assemblee.ts`, réglage `G.opt.ag`) : vote sur la gestion
  (avertissement sous 50 %, révocation au deuxième vote perdu de suite), dividende si la caisse est pleine, recapitalisation
  si elle est dans le rouge (l'actionnaire principal pèse ensuite sur les votes), sinon présentation du projet. Vote calé
  pour qu'un président moyen passe : il faut une confiance des actionnaires effondrée deux ans de suite pour être renvoyé.
  Banc (graine 100, 8 × 50) : budget moyen L1 132,8 → 121,9 M€ (95 à 145 selon le monde), L2 23,4 → 22,7 ; le bot du banc,
  président faible, est renvoyé 0 à 3 fois par monde et chaque renvoi recommence un monde neuf
- [x] Groupes de supporters (`src/events/supporters.ts`, réglage `G.opt.grp`) : ultras du kop, familles et abonnés, associations,
  chacun son humeur (résultats, derbys, prix des places). Effets : affluence, ambiance (avantage du terrain), banderoles et
  fumigènes (amende) dans le match en direct, grève des encouragements. Revendications (prix, tribune debout, garder le joueur
  emblématique, confort, déplacements, résultats) : recevoir, accorder ou refuser. Panneau Tribunes dans l'onglet Personnages.
  Empreintes inchangées ; banc (graine 100, 8 × 50) : budget moyen L1 121,9 → 127,6 M€, dans le bruit

## Étape 7 — Moments forts
- [x] Multiplex de la dernière journée (`src/season/multiplex.ts`) : pendant notre match en direct, les autres matchs de la
  division et le classement minute par minute (zones, flèches, place en direct). Aucun tirage : empreintes et banc inchangés
- [x] Dernier jour du mercato (`src/events/deadline.ts`, réglage `G.opt.dl`) : la veille de la fermeture, jusqu'à trois appels
  heure par heure (joueur bradé, offre folle pour l'un des nôtres, joueur qui force son départ). Empreintes inchangées ;
  banc (graine 100, 8 × 50) : budget moyen L1 127,6 → 124,2 M€, dans le bruit
- [x] Choix de la ville (`data/villes.json`, `src/world/villes.ts`) : 43 vraies villes sur une carte de France à la création
  (ou une ville inventée, sans effet). Public potentiel (population, ferveur : affluence et abonnements), région, rival de
  départ au nom de la ville voisine. Aperçu du blason et du maillot en grand. Partie par défaut inchangée (empreintes)
- [x] Stade dessiné (`src/economy/stadeDessin.ts`, onglet Stade) : vue du ciel qui grandit avec les travaux (profondeur des
  tribunes, toits, éclairage, écran géant, loges, boutique, tribune debout, pelouse chauffée)
- [x] Bureau : affiche du prochain match (`src/season/affiche.ts`) aux couleurs du club, places et points des deux clubs, enjeu
  (derby, choc, maintien, coupe, leader), prochains rendez-vous (fin ou ouverture du mercato, derby, coupe, Europe, dernières journées)
- [x] Match en direct : terrain entouré de tribunes aux couleurs des deux clubs (`colsOf`), ballon qui roule, « BUT ! » rayé
  et tribunes qui sautent ; correction : le panneau du but, caché, voilait la pelouse
- [x] Avant-match et résumé du match en images (`src/season/avantMatch.ts`, Bureau) : onze probable, absents, météo, affluence
  attendue, cotes ; actions clés du dernier match dessinées (réglage `G.opt.res`, actions gardées dans `G.last.ev`)
- [x] Une du journal local après chaque match (`src/season/une.ts`, Bureau) : journal de la ville, titre selon le score et le
  contexte (derby, coupe, Europe, play-offs, série de victoires ou de défaites, leader), chapeau (lieu, affluence, place au
  classement), photo dessinée aux couleurs du club. Aucun tirage : empreintes inchangées
- [x] Trophées de fin de saison (`src/season/trophees.ts`, bilan, réglage `G.opt.troph`) : joueur et jeune de la saison du club,
  équipe type de la division (chaque joueur jugé par rapport à son club, puis selon le classement final : le champion y place
  plusieurs joueurs), joueur de l'année. Aucun tirage : empreintes inchangées
- [x] Succès du président (`src/events/succes.ts`, onglet Histoire, réglage `G.opt.succ`) : 22 objectifs en quatre familles
  (ascension, terrain, gestion, durée), débloqués une fois, annoncés dans le journal. Aucun tirage : empreintes inchangées
