// Référentiel économique, typé. Les valeurs viennent de data/*.json (source unique, partagée avec l'ancien code).
import sponsors from '../../data/sponsors.json' with { type: 'json' };
import stade from '../../data/stade.json' with { type: 'json' };
import club from '../../data/club.json' with { type: 'json' };
import competitions from '../../data/competitions.json' with { type: 'json' };

/** Emplacement de sponsor : nom et part du sponsoring total de la division */
export interface Slot { n: string; s: number }
export const SLOTS = sponsors.SLOTS as Record<string, Slot>;
/** Marques locales, marques risquées (mieux payées, mal vues), équipementiers */
export const BR: string[] = sponsors.BR;
export const RISKY: string[] = sponsors.RISKY;
export const EQ: string[] = sponsors.EQ;

/** Équipement du stade ou du club : coût de chaque niveau (null = calculé à part, comme les loges) */
export interface Item { g: string; t: string; c: number[] | null; lv?: string[]; /** durée du chantier (semaines) par niveau */ w: number[]; [k: string]: unknown }
export const ITEMS = stade.ITEMS as unknown as Record<string, Item>;
/** Licence club par division : capacité, éclairage et pelouse minimum */
export const LIC = stade.LIC as { cap: number; ecl: number; pel: number }[];
/** Staff médical : salaire annuel par niveau */
export const MEDS = club.MEDS as Record<'doc' | 'kine', { t: string; d: string; sal: number[] }>;

/** Coupes d'Europe : nom, primes (participation, victoire, nul, tours…), fourchette de niveau des adversaires */
export const EUP = competitions.EUP as Record<string, { n: string; st: number; w: number; d: number; [k: string]: unknown }>;

/** Coupe de France : nom des tours, primes ; Europe : tours à élimination (clé, journée, nom) */
export const CUPR: string[] = competitions.CUPR;
export const CUPP: number[] = competitions.CUPP;
/** Journée de championnat après laquelle se joue chaque tour de coupe, journées de la phase de ligue européenne */
export const CUPAT: number[] = competitions.CUPAT;
export const EUAT: number[] = competitions.EUAT;
export const EUKO = competitions.EUKO as [string, number, string][];
/** Régions de recrutement des recruteurs */
export const REG = club.REG as Record<string, { n: string; d: string; pm: number; y: number; nat?: string[]; rb?: number; pb?: number }>;
/** Types de blessure : [durée maximale en semaines, nom] */
export const INJ = club.INJ as [number, string][];

/** Charges sociales : 1 € de salaire brut coûte 1,42 € au club */
export const CH = 1.42;
/** Coût d'une place lors d'un agrandissement, et nombre de places par agrandissement */
export const SEAT = 3500, EXT = 1000;

/** Profils de départ de notre club : trésorerie, dette, stade, jauges, niveau de l'effectif… */
export interface Profile { t: string; d: string; cash: number; debt: number; cap: number; supp: number; media: number; actio: number; base: number; form: number; train: number; vol: number; young?: boolean | number }
export const PROF = club.PROF as Profile[];
/** Couleurs proposées (principale, secondaire) */
export const COLS = club.COLS as [string, string][];
