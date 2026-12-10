// Villes de France proposées à la création (data/villes.json). Le club reste fictif ; la ville donne un public potentiel
// (population et ferveur : affluence et abonnements) et le nom du rival de départ (la ville voisine la plus proche).
// Une ville tapée à la main (inventée) n'a aucun effet : public moyen, comme dans l'original.
import villes from '../../data/villes.json' with { type: 'json' };
import { cl } from '../util/random.ts';

export interface Ville { n: string; r: string; pop: number; fv: number; la: number; lo: number }
export const VILLES = villes.VILLES as Ville[];

/** Public potentiel (multiplie l'affluence) : 0,75 pour une petite ville, 1,3 pour une grande, fois la ferveur */
export const publicVille = (v: Ville): number => Math.round(cl((v.pop / 200) ** .35, .75, 1.3) * v.fv * 100) / 100;

/** Distance approchée (km) entre deux villes */
const dist = (a: Ville, b: Ville): number => {
  const dx = (a.lo - b.lo) * 111 * Math.cos((a.la + b.la) / 2 * Math.PI / 180), dy = (a.la - b.la) * 111;
  return Math.hypot(dx, dy);
};

/** La ville voisine la plus proche (le rival de départ) */
export const voisine = (i: number): Ville => VILLES.filter((_, k) => k !== i).sort((a, b) => dist(VILLES[i], a) - dist(VILLES[i], b))[0];

/** La ville de ce nom (sans tenir compte des majuscules), sinon -1 */
export const villeNommee = (t: string): number => VILLES.findIndex(v => v.n.toLowerCase() === t.trim().toLowerCase());

// ---- Carte de France (écran de création) : projection simple dans un cadre de 100 × 100 ----
const LO0 = -5.3, LO1 = 9.8, LA0 = 41.2, LA1 = 51.3, K = Math.cos(46.3 * Math.PI / 180);
/** Position d'un point (latitude, longitude) sur la carte */
export const projeter = (la: number, lo: number): [number, number] =>
  [Math.round((lo - LO0) * K / ((LO1 - LO0) * K) * 1000) / 10, Math.round((LA1 - la) / (LA1 - LA0) * 1000) / 10];

/** Contour simplifié de la France continentale et de la Corse (latitude, longitude) */
const FRANCE: [number, number][] = [
  [51.09, 2.54], [50.95, 1.6], [50.37, 1.56], [50.05, 1.45], [49.7, 0.2], [49.43, 0.1], [49.33, -0.4], [49.39, -1.2], [49.72, -1.27],
  [49.65, -1.94], [48.85, -1.57], [48.65, -2.0], [48.83, -3.2], [48.7, -4.1], [48.36, -4.77], [48.03, -4.6], [47.8, -4.15],
  [47.68, -3.2], [47.5, -2.85], [47.28, -2.2], [46.95, -2.15], [46.5, -1.78], [46.12, -1.15], [45.65, -1.25], [45.0, -1.15],
  [44.3, -1.3], [43.5, -1.52], [43.3, -1.78], [42.98, -0.75], [42.8, 0.3], [42.7, 1.45], [42.43, 2.75], [42.52, 3.17],
  [43.2, 3.12], [43.55, 3.95], [43.4, 4.85], [43.3, 5.35], [43.1, 5.9], [43.18, 6.6], [43.55, 7.0], [43.78, 7.53],
  [44.15, 7.65], [44.42, 6.88], [45.1, 6.65], [45.4, 7.15], [45.92, 6.82], [46.4, 6.78], [46.15, 6.1], [46.6, 6.1],
  [47.3, 7.0], [47.58, 7.6], [48.1, 7.58], [48.97, 8.22], [49.07, 7.0], [49.45, 6.4], [49.55, 5.8], [49.8, 4.85],
  [50.15, 4.18], [50.3, 3.7], [50.75, 3.1], [51.09, 2.54],
];
const CORSE: [number, number][] = [[43.0, 9.45], [42.55, 9.53], [42.0, 9.4], [41.38, 9.22], [41.6, 8.8], [42.05, 8.6], [42.6, 8.7], [43.0, 9.35]];
const chemin = (pts: [number, number][]) => 'M' + pts.map(([la, lo]) => projeter(la, lo).join(' ')).join('L') + 'Z';
/** Tracés SVG de la carte (cadre 0 0 100 100) */
export const CARTE = [chemin(FRANCE), chemin(CORSE)];
