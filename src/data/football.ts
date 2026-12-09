// Référentiel du jeu, typé. Les valeurs viennent de data/*.json : c'est la source unique,
// partagée avec l'ancien code (scripts/build.mjs les assemble dans le jeu).
// Pour changer un chiffre : modifier le JSON, pas ce fichier.
import type { AttrKey, Formation, Line, Role, StyleKey } from '../types.ts';
import divisions from '../../data/divisions.json' with { type: 'json' };
import noms from '../../data/noms.json' with { type: 'json' };
import football from '../../data/football.json' with { type: 'json' };

export interface Division {
  /** Nom */ n: string;
  /** Droits TV */ tv: number;
  /** Fourchette de niveau des adversaires */ opp: [number, number];
  /** Sponsoring de référence */ sp: number;
  /** Affluence de référence */ dem: number;
  /** Prix du billet de référence */ ref: number;
  /** Multiplicateur économique */ dm: number;
  /** Fourchette de salaire d'entraîneur */ coach: [number, number];
  loge: number; mer: number; staff: number; seats: number;
  /** Fourchette de budget des clubs IA */ bud: [number, number];
}
export interface Style {
  n: string;
  d: string;
  /** Attributs recherchés : [qui (ligne, poste, W = côtés, * = tous), attribut, poids] */
  k: [string, AttrKey, number][];
  /** Affinité avec les systèmes */
  syn: Partial<Record<Formation, number>>;
}

export const DIV = divisions.DIV as Division[];
/** Niveau moyen d'un joueur par division */
export const LVL: number[] = divisions.LVL;

export const FN: string[] = noms.FN;
export const LN: string[] = noms.LN;
export const NATP: string[] = noms.NATP;
/** Villes et préfixes (FC, AS…) des clubs fictifs */
export const TOWNS: string[] = noms.TOWNS;
export const PRE: string[] = noms.PRE;
/** Clubs étrangers (acheteurs et vendeurs hors du championnat) */
export const EUC: string[] = noms.EUC;

/** Libellé de chaque ligne */
/** Les quatre lignes : gardien, défense, milieu, attaque */
export const PO = football.PO as Line[];
export const POS = football.POS as Record<Line, string>;
/** Poste → [ligne, libellé] */
export const ROLES = football.ROLES as Record<Role, [Line, string]>;
/** Profil d'attributs typique de chaque poste (écarts VIT, TIR, PAS, DRI, DEF, PHY) */
export const RO_OFF = football.RO_OFF as Record<Role, number[]>;
/** Répartition des postes au sein d'une ligne (tirage d'un poste) */
export const RO_MIX = football.RO_MIX as unknown as Record<Line, [Role, number][]>;
/** Postes voisins et adéquation */
export const NEAR = football.NEAR as Partial<Record<Role, Partial<Record<Role, number>>>>;
/** Systèmes, ligne par ligne */
export const FS = football.FS as Record<Formation, Role[][]>;
export const STYL = football.STYL as unknown as Record<StyleKey, Style>;
/** Calibrage de styleFit : score « neutre » de chaque style */
export const STC = football.STC as Record<StyleKey, number>;
/** Styles de prédilection de chaque profil d'entraîneur */
export const COACH_STY = football.COACH_STY as Record<string, StyleKey[]>;
/** Profils d'entraîneur et leurs bonus */
export const STY = football.STY as unknown as [string, Partial<Record<'tac' | 'hum' | 'jeu' | 'ego', number>>][];
/** Clés d'attributs : gardiens (G) et joueurs de champ (O) */
export const AK = football.AK as Record<'G' | 'O', AttrKey[]>;
/** Poids des attributs dans la note, par ligne */
export const AW = football.AW as Record<Line, number[]>;
/** Profil d'attributs typique de chaque ligne */
export const AP = football.AP as Record<Line, number[]>;

// ---- Déduits des données (comme dans core.js) ----
export const FORMATIONS = Object.keys(FS) as Formation[];
/** Nombre de joueurs par ligne pour chaque système */
export const FORM = Object.fromEntries(FORMATIONS.map(f => [f,
  FS[f].flat().reduce((a, r) => (a[ROLES[r][0]]++, a), { G: 0, D: 0, M: 0, A: 0 } as Record<Line, number>)])) as Record<Formation, Record<Line, number>>;
export const STYLES = Object.keys(STYL) as StyleKey[];
/** Consigne du président à l'entraîneur avant un gros match : prudence, pressing, rotation (data/football.json, CONS) */
export type ConsigneK = 'prud' | 'pres' | 'rot';
export interface Consigne {
  n: string; h: string;
  /** Styles d'entraîneur que la consigne contredit */ contre: StyleKey[];
  /** Effets dans le moteur, ajoutés aux effets du style */ mod: { pp?: number; ar?: number; oar?: number; dq?: number; oq?: number; fat?: number };
  /** Fatigue et risque de blessure après le match (×) */ apres?: number;
  /** Nombre de titulaires mis au repos */ repos?: number;
}
export const CONS = football.CONS as unknown as Record<ConsigneK, Consigne>;
