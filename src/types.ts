// Types du jeu, relevés sur une vraie sauvegarde (tests/saves/v4-ligue3-j10.json) et sur src/legacy.
// Les noms courts sont ceux du JSON sauvegardé : les renommer casserait les parties existantes.

/** Ligne : Gardien, Défense, Milieu, Attaque */
export type Line = 'G' | 'D' | 'M' | 'A';
/** Les 12 postes précis */
export type Role = 'GB' | 'DC' | 'DG' | 'DD' | 'MDC' | 'MC' | 'MOC' | 'MG' | 'MD' | 'AG' | 'AD' | 'BU';
export type Formation = '4-4-2' | '4-3-3' | '4-2-3-1' | '4-1-4-1' | '4-3-1-2' | '3-5-2' | '3-4-3' | '5-3-2';
export type StyleKey = 'pos' | 'pres' | 'contre' | 'ailes' | 'direct' | 'bloc';
/** Attributs : joueurs de champ (VIT…PHY) et gardiens (PLO…REF, plus VIT) */
export type AttrKey = 'VIT' | 'TIR' | 'PAS' | 'DRI' | 'DEF' | 'PHY' | 'PLO' | 'MAI' | 'JAP' | 'PLA' | 'REF';
/** Division : 0 = Ligue 3, 1 = Ligue 2, 2 = Ligue 1 */
export type DivIndex = 0 | 1 | 2;

export interface Player {
  id: string;
  /** Nom complet */
  n: string;
  pos: Line;
  /** Note générale (30-95) */
  r: number;
  age: number;
  /** Potentiel réel, et potentiel estimé par le staff */
  pot: number;
  pe?: number;
  /** Années de contrat restantes */
  ct: number;
  nat: string;
  /** Salaire annuel brut (€) */
  w: number;
  /** Écarts des 6 attributs par rapport à la note (voir AK) */
  o?: number[];
  /** Poste naturel, poste secondaire */
  ro?: Role;
  r2?: Role;
  /** Multiplicateur de valeur (joueurs réels importés) */
  vm?: number;
  /** Ambition (4-18) : plus elle est haute, moins il accepte de descendre de division */
  amb?: number;
  loan?: boolean | number;
  /** Joueur prêté : club propriétaire (« ME » = un de nos joueurs, prêté à un autre club) */
  lo?: string | boolean | number | null;
  aca?: number;
  from?: string;
  rid?: string | number;
  club?: string;
  // ---- Suivi en cours de saison (ajouté par own() ou par la simulation) ----
  inj?: number; sus?: number; fit?: number; mor?: number;
  g?: number; mj?: number; pd?: number; nt?: number; cj?: number; cr?: number;
  fr?: number; tl?: number; tm?: number; tg?: number; rk?: number; spec?: number; it?: string; y1?: number;
  ln?: number[]; sh?: unknown[]; ih?: unknown[];
  /** Historique des notes : [saison, note] */
  h?: [number, number][];
  /** Clauses du contrat signé avec nous (facultatives : absentes des contrats d'avant) */
  k?: Contrat;
}

/** Une saison du palmarès : champions de L3, L2, L1 (identifiant et nom à l'époque), vainqueur de la Coupe de France */
/** Groupes de supporters (réglage g.opt.grp) : humeurs des ultras (u), des familles (f), des associations (a) ; grv : matchs de
 * grève des encouragements restants ; deb : tribune debout ; dc : étape de la dernière revendication ; keep : joueur promis aux ultras */
export interface Tribunes { u: number; f: number; a: number; grv?: number; deb?: number; dc?: number; keep?: { id: string; n: string; s: number } }

/** Promesse faite en conférence de presse : gagner le match de l'étape ci ('win'), garder l'entraîneur n jusqu'à l'étape ci
 * ('coach'), recruter avant la fin du mercato ('renf' : ids = effectif au moment de la promesse) ; s : saison */
export interface Promesse { k: 'win' | 'coach' | 'renf'; ci: number; s: number; o?: string; n?: string; ids?: string[] }
export interface PalmSaison { y: number; ch: { id: string; n: string }[]; cdf?: { id: string; n: string } }

/** Clauses d'un contrat (négociation avec le joueur ; intéressement : avec son ancien club) */
export interface Contrat {
  /** Prime par match joué (€ brut, chargée comme le salaire) */
  pm?: number;
  /** Clause de descente : salaire −30 % en cas de relégation (une fois) */
  cd?: 1;
  /** Prime de montée (€, une fois) */
  pu?: number;
  /** Clause libératoire (€) : un club qui la paie emmène le joueur pendant le mercato */
  cl?: number;
  /** Intéressement dû à l'ancien club : nom du club, part de la plus-value, indemnité payée */
  rv?: { c: string; pct: number; px: number };
}

export interface Club {
  id: string;
  n: string;
  div: DivIndex;
  /** Budget annuel (€) */
  bud: number;
  /** Qualité tactique de l'entraîneur (40-80) */
  tac: number;
  sq: Player[];
  f: Formation;
  sty?: StyleKey;
  /** Force calculée (clubStr) */
  s: number;
  /** Rang budgétaire « structurel » dans la division (0 = le plus petit budget, 1 = le plus gros) */
  bt?: number;
  /** Division pour laquelle bt a été calculé */
  bdiv?: number;
}

/** Ligne de classement */
export interface TableRow { P: number; W: number; D: number; L: number; F: number; A: number; pts: number }

export interface Coach {
  n: string;
  /** Profil : « Le tacticien », « Le gourou »… */
  st: string;
  tac: number; hum: number; jeu: number; ego: number; conf: number;
  pref: Formation | string;
  sal: number;
  f?: Formation;
  sty?: StyleKey;
  /** Style réellement appliqué (peut différer de sty) */
  ps?: StyleKey;
}

/** Une case de la composition, telle que rendue par bestXI */
export interface XISlot {
  sl: Role;
  pos: Line;
  p: Player | null;
  fit: number;
  /** Pénalité de note hors poste */
  off: number;
  /** Note effective sur cette case */
  e: number;
  /** Hors poste (fit < 0,85) */
  hp?: boolean;
}

export interface MatchEvent {
  /** Minute */
  m: number;
  t: 'goal' | 'chance' | 'sub' | 'yel' | 'red' | 'inj';
  /** 1 si l'événement concerne notre club */
  me: 0 | 1;
  txt: string;
  sc?: Player; as?: Player | null; p?: Player; sv?: unknown;
}

/**
 * État complet d'une partie (objet global G, sauvé en JSON).
 * Seuls les champs déjà utilisés par le code TypeScript sont détaillés ; les autres viendront
 * au fur et à mesure du portage.
 */
export interface GameState {
  v: number;
  /** pub : public potentiel de la ville (src/world/villes.ts ; absent pour une ville inventée), reg : sa région */
  club: { name: string; city: string; c1: string; c2: string; cr?: Record<string, number>; motto?: string; pub?: number; reg?: string };
  season: number;
  year: number;
  div: DivIndex;
  diff?: number;
  cash: number; debt: number; cap: number;
  supp: number; media: number; actio: number;
  form: number; train: number; loges: number; morale: number;
  coach: Coach;
  sq: Player[];
  clubs: Record<string, Club>;
  /** Clubs de chaque division ; « ME » = notre club */
  L: string[][];
  free: Player[];
  week: number;
  forced?: string | null;
  /** Classement de chaque division : club → ligne */
  tab?: Record<string, TableRow>[];
  /** Montées et descentes de fin de saison, par division */
  mv?: { up: Record<number, string[]>; down: Record<number, string[]> };
  news: string[];
  // ---- Calendrier (src/season/matchday.ts) ----
  opt?: { live?: boolean; [k: string]: unknown };
  /** Étape du tutoriel, heure de la dernière sauvegarde */
  tuto?: number; saved?: number;
  /** Prix de référence de la division la saison dernière (pour ajuster le billet), hausse de jauge de la saison */
  lastRef?: number; capRaise?: number;
  /** Coupe de France */
  cup?: { alive: boolean; hist: { k: number; opp: string; us: number; th: number; won: boolean }[] };
  cups: number;
  titlesEu?: number;
  /** Rencontres de chaque division : journée → [domicile, extérieur] (indices dans G.L[d]) */
  fix?: [number, number][][][];
  /** Joueurs ayant joué le dernier match */
  lastXI?: Set<string>;
  lastStats?: { poss: number; sh: number; sot: number; shT: number; sotT: number };
  /** Volatilité des actionnaires */
  vol: number;
  injN?: number;
  /** Rapports des recruteurs */
  short: ScoutReport[];
  /** Travaux en cours */
  proj: Project[];
  // ---- Mercato (src/world/transfers.ts) ----
  /** Joueurs à l'étranger proposés au mercato */
  abroad: Player[];
  /** Pourcentages à la revente sur nos anciens jeunes */
  sellon?: { id: string; n: string; pct: number }[];
  /** Joueurs proposés au mercato : club (ABR = étranger, FREE = libre) et joueur ; key = titulaire */
  market?: { cid: string; id: string; key?: boolean }[];
  // ---- Saison (src/season) ----
  /** Journal du club (le plus récent en premier, 80 au plus) */
  log: string[];
  /** Calendrier et position dans le calendrier */
  cal?: CalEntry[];
  ci?: number;
  /** Objectif annoncé : 0 maintien, 1 top 8, 2 montée (ou podium en L1) */
  obj?: number | null;
  /** Résultats des barrages et playoffs de la saison (lignes du bilan) */
  poRes: string[];
  /** Classements finals de la saison (identifiants, du 1er au 18e) par division */
  final?: string[][];
  /** Play-offs et barrages en cours (joués journée par journée) */
  po?: PoState | null;
  /** Coupe d'Europe gagnée pour la saison suivante (LDC, LE, LC) */
  euNext?: string | null;
  /** Clubs sortis du monde (relégués en National 2) à la fin de la saison : nom et niveau, pour afficher le classement
   * final jusqu'au début de la saison suivante (supprimé par startSeason) */
  gone?: Record<string, { n: string; s: number }>;
  hist: { s: number; y: number; d: string; r: number; b: string }[];
  /** Palmarès du football français, saison par saison (réglage g.opt.hist ; facultatif) */
  wh?: PalmSaison[];
  fin: { y: number; d: string; r: number; rev: number; exp: number; tin: number; tout: number; att: number; cash: number }[];
  titles: number;
  celeb?: { t: string; ic: string; txt: string; y: string }[];
  troph?: { t: string; ic: string; y: string }[];
  rec?: Record<string, { v: number; txt: string }>;
  /** Succès du président débloqués : id → saison (src/events/succes.ts ; réglage opt.succ) */
  succ?: Record<string, string>;
  alltime?: Record<string, Legend>;
  legends?: (Legend & { id: string })[];
  over?: string | null;
  modal?: { k: string; lines?: string[]; [k: string]: unknown } | null;
  /** Saison en National 2 en cours */
  n2?: number;
  pendingSeason?: boolean;
  // ---- Dossiers du président (src/events) ----
  /** Dossiers en attente (le premier est affiché ; out = réponse une fois le choix fait) */
  pending: PendingEvent[];
  /** Consigne du président pour le match de l'étape ci du calendrier (facultatif : absente = aucune) */
  cons?: { ci: number; k: 'prud' | 'pres' | 'rot' };
  /** Offres des clubs IA (réglage g.opt.offres) : joueur visé → étape du calendrier de la dernière offre (facultatif) */
  bids?: Record<string, number>;
  /** Conférences de presse (réglage g.opt.presse) : étape du calendrier de la dernière conférence d'avant-match, semaine de la
   * dernière conférence de crise, promesses faites devant la presse (facultatifs) */
  pci?: number;
  /** Assemblée générale (réglage g.opt.ag) : votes perdus de suite, poids de l'actionnaire principal (recapitalisations) */
  agl?: number;
  grp?: Tribunes;
  /** Dernier jour du mercato (réglage g.opt.dl) : étape où ses appels ont été posés */
  dlc?: number;
  agp?: number;
  pcw?: number;
  prom?: Promesse[];
  /** La partie utilise la base de vrais joueurs importée (CSV) */
  useDb?: boolean;
  /** Personnages : maire, leader des ultras, agent, journaliste, président rival, actionnaire */
  npc?: Record<string, Npc>;
  /** Candidats au poste d'entraîneur après un limogeage */
  cands?: Coach[] | null;
  /** Recruteurs proposés à l'embauche */
  scands?: Scout[] | null;
  /** Année de la subvention de la mairie, de la hausse du loyer, de l'apport de l'actionnaire */
  subY?: number; loyY?: number; injY?: number;
  // ---- Économie (src/economy) ----
  /** Prix du billet */
  price: number;
  /** Cinq derniers résultats (V, N, D) */
  form5: string[];
  /** Total annuel des sponsors (recalculé) */
  sponsor: number;
  spons?: Sponsors;
  inf?: Infra;
  abo?: { n: number; rev: number } | null;
  /** Europe : compétition jouée cette saison */
  eu?: EuCampaign | null;
  rival?: string;
  med: { doc: number; kine: number };
  scouts: Scout[];
  /** Académie : enfants de 10 à 16 ans */
  acad: Kid[];
  /** Sommes dues (transferts à payer) et à recevoir */
  dues: { amt: number; [k: string]: unknown }[];
  recv: { amt: number; [k: string]: unknown }[];
  dncg?: { cap: number; ban: boolean } | null;
  /** Bilan de la saison en cours */
  sea?: { rev: number; exp: number; tin: number; tout: number; att: number[]; cash: number[]; [k: string]: unknown };
  /** Dernier match joué */
  last?: { k: 'V' | 'N' | 'D'; gate?: number; inc?: number; out?: number; [k: string]: unknown } | null;
  [champ: string]: unknown;
}

/**
 * Étape du calendrier : t = L championnat (r = journée), C coupe (k = tour), E Europe (k = lp phase de ligue,
 * md = journée, ou po/r16/qf/sf/f), I trêve, P barrages journée par journée (k = 1 à 4), PO barrages d'un coup, END fin
 */
export interface CalEntry { d: number | string; t: string; r?: number; k?: number | string; md?: number; [x: string]: unknown }
/** Campagne européenne */
export interface EuCampaign { comp: string; pts: number; md: number; alive: boolean; hist: unknown[]; stage: string; [k: string]: unknown }
/** Recruteur */
export interface Scout { id: string; n: string; lv: number; sal: number; reg: string | null; wk: number }
/** Rapport de recruteur : fourchettes de note (rl-rh) et de potentiel (pl-ph) estimées */
export interface ScoutReport { p: Player; cid: string; club: string; disc: number; rl: number; rh: number; pl: number; ph: number; by: string; lv: number; reg: string; wk: number }
/** Chantier : agrandissement (ext), toit (cov) ou équipement ; w = semaines restantes */
export interface Project { k: string; st?: string; seats?: number; w: number; [k: string]: unknown }
/** Play-offs : classements finals, vainqueurs, matchs aller, lignes de résultat */
export interface PoState { T: string[][]; w: Record<string, string>; leg: Record<string, [string, number, number]>; res: string[] }

/** Enfant de l'académie (devient joueur en signant son premier contrat) */
export interface Kid { id: string; n: string; pos: Line; age: number; pot: number; r: number; off: number; nat: string; ro?: Role }
/** Ancien joueur marquant du club */
export interface Legend { n: string; pos: Line; tm: number; tg: number; y1: number; y2: number; why: string; /** hommage déjà rendu */ hon?: number }

/** Contrat ou offre de sponsor */
export interface SponsorDeal {
  id: string;
  /** Marque */ b: string;
  /** Montant annuel */ a: number;
  /** Années restantes */ y: number;
  risky: boolean;
  /** Part des ventes de maillots (équipementier) */ share?: number;
  /** Prime : par victoire (win) ou en cas de montée (up) */ bon?: { t: 'win' | 'up'; v: number };
}
export interface Sponsors {
  /** Contrats en cours, par emplacement (null = libre) */
  c: Record<string, SponsorDeal | null>;
  /** Offres reçues pour les emplacements libres */
  off: Record<string, SponsorDeal[]>;
  comp: Record<string, unknown>;
}
export interface Stand { n: string; cap: number; cov: number }
/** Stade et équipements */
export interface Infra {
  /** Le club est propriétaire (sinon il paie un loyer) */
  own: boolean;
  rentMul?: number;
  /** Niveau de chaque équipement */
  lvl: Record<string, number>;
  /** Les 4 tribunes (O, E, N, S) */
  st: Record<string, Stand>;
}

/** Dossier en attente : type (clé de E), contexte tiré à la création, réponse une fois choisi */
export interface PendingEvent { id: string; c: Record<string, any>; out?: string | null }
/** Personnage : nom, relation (0-100), souvenirs (les 8 derniers) */
export interface Npc { n: string; rel: number; mem: { y: number; txt: string; d: number }[] }
