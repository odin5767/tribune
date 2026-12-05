// Stade et équipements : niveaux, coûts, licence, loyer, entretien.
// Portage fidèle de core.js (lv, costOf, covN, licOK, rent, infUpkeep, infInit, capSum).
import type { GameState } from '../types.ts';
import { DIV } from '../data/football.ts';
import { ITEMS, LIC } from '../data/economy.ts';

/** Multiplicateur économique de la division, et sa racine (pour les coûts qui croissent moins vite) */
export const dm = (g: GameState): number => DIV[g.div].dm;
export const sq2 = (g: GameState): number => Math.sqrt(dm(g));

/** Niveau d'un équipement (loges, entraînement et formation sont rangés à part dans l'état) */
export const lv = (g: GameState, k: string): number =>
  k === 'loge' ? g.loges : k === 'train' ? g.train : k === 'form' ? g.form : (g.inf && g.inf.lvl[k]) || 0;

/** Prix du prochain niveau */
export const costOf = (g: GameState, k: string): number =>
  k === 'loge' ? Math.round(1.5e6 * sq2(g) * (g.loges + 1) / 1e3) * 1e3 : ITEMS[k].c![lv(g, k)];

/** Nombre de tribunes couvertes */
export const covN = (g: GameState): number => (g.inf ? Object.values(g.inf.st).filter(s => s.cov).length : 1);

/** Le stade respecte-t-il la licence de la division d ? (sinon jauge réduite à 70 %) */
export const licOK = (g: GameState, d: number): boolean => {
  const L = LIC[d];
  return g.cap >= L.cap && lv(g, 'ecl') >= L.ecl && lv(g, 'pel') >= L.pel;
};

/** Loyer annuel versé à la ville si le club n'est pas propriétaire */
export const rent = (g: GameState): number => (g.inf && !g.inf.own ? g.cap * 15 * (g.inf.rentMul || 1) : 0);

/** Entretien annuel : 8 € par place, loyer, centres d'entraînement et de formation, 2 % de la valeur des équipements */
export function infUpkeep(g: GameState): number {
  let u = g.cap * 8 + rent(g) + (g.form + g.train) * 102e3;
  for (const k of Object.keys(ITEMS)) {
    const c = ITEMS[k].c;
    if (c) for (let i = 0; i < lv(g, k) && i < c.length; i++) u += c[i] * .02;
  }
  return u;
}

/** Stade de départ (locataire), réparti en 4 tribunes */
export function infInit(g: GameState): void {
  const c = g.cap;
  g.inf = {
    own: false,
    lvl: { pel: g.div >= 2 ? 1 : 0, ecl: g.div > 0 ? 1 : 0, ecr: 0, buv: 0, bou: 0, sec: 0, mus: 0, vid: 0, int: 0 },
    st: {
      O: { n: 'Tribune d’honneur', cap: Math.round(c * .3), cov: 1 },
      E: { n: 'Tribune Est', cap: Math.round(c * .3), cov: 0 },
      N: { n: 'Virage Nord', cap: Math.round(c * .2), cov: 0 },
      S: { n: 'Virage Sud', cap: 0, cov: 0 },
    },
  };
  g.inf.st.S.cap = c - g.inf.st.O.cap - g.inf.st.E.cap - g.inf.st.N.cap;
}

/** Capacité totale des tribunes */
export const capSum = (g: GameState): number => Object.values(g.inf!.st).reduce((a, s) => a + s.cap, 0);
