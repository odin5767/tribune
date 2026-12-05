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
  loan?: boolean | number;
  /** Prêté ailleurs (indisponible) */
  lo?: boolean | number;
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
}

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
  club: { name: string; city: string; c1: string; c2: string; cr?: Record<string, number>; motto?: string };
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
  [champ: string]: unknown;
}
