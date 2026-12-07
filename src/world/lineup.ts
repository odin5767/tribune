// Composition : meilleur onze, adéquation au style de jeu, choix du système et du style, force d'un club.
// Portage fidèle de src/legacy/core.js (vérifié par tests/unit/lineup.test.ts).
import type { Club, Formation, Player, Role, StyleKey, XISlot } from '../types.ts';
import { FORMATIONS, FS, ROLES, STC, STYL, STYLES } from '../data/football.ts';
import { atv, fit } from './players.ts';
import { cl, pick } from '../util/random.ts';

/** Effectif préparé pour bestXI : joueurs disponibles, score de base et adéquation par poste (calculée une fois) */
interface Pool { h: Player[]; base: number[]; fits: Map<Role, number>[] }
function pool(sq: Player[], me: boolean, forced: string | null): Pool {
  const h = sq.filter(p => !p.inj && !p.sus && !p.lo);
  const base = h.map(p => p.r - (me ? Math.max(0, 85 - (p.fit ?? 100)) / 2.5 : 0) + (me && forced === p.id ? 50 : 0));
  return { h, base, fits: h.map(() => new Map()) };
}
const fitIn = (P: Pool, k: number, sl: Role): number => {
  let f = P.fits[k].get(sl);
  if (f === undefined) P.fits[k].set(sl, f = fit(P.h[k], sl));
  return f;
};
/**
 * Affectation : chaque joueur essayé sur chaque case (note − pénalité hors poste), puis les meilleures paires retenues.
 * L'original trie toutes les paires (tri stable : à score égal, la paire de plus petit numéro joueur × case d'abord) et
 * les prend dans l'ordre si la case et le joueur sont libres. Même résultat, plus vite : à chaque tour, la meilleure
 * paire encore possible (à égalité, le plus petit numéro). Si un score n'est pas un nombre (NaN), le tri de
 * l'original est gardé tel quel, car l'ordre n'y est plus défini que par l'algorithme de tri.
 */
function assign(P: Pool, f: Formation | string, me: boolean): XISlot[] {
  const SL = (FS[f as Formation] || FS['4-4-2']).flat(), m = SL.length, n = P.h.length;
  const L: XISlot[] = SL.map(sl => ({ sl, pos: ROLES[sl][0], p: null, fit: 0, off: 0, e: 35 }));
  const N = n * m, sc = new Float64Array(N);
  let nan = false;
  for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) {
    const v = sc[k * m + i] = P.base[k] - (1 - fitIn(P, k, SL[i])) * 35;
    if (v !== v) nan = true;
  }
  const used = new Uint8Array(n), full = new Uint8Array(m);
  if (nan) {
    const ord: number[] = Array.from({ length: N }, (_, j) => j);
    ord.sort((a, b) => sc[b] - sc[a]);
    for (const j of ord) {
      const k = (j / m) | 0, i = j - k * m;
      if (full[i] || used[k]) continue;
      L[i].p = P.h[k]; full[i] = used[k] = 1;
    }
  } else {
    for (let left = Math.min(n, m); left > 0; left--) {
      let bj = -1, bv = -Infinity;
      for (let k = 0; k < n; k++) {
        if (used[k]) continue;
        for (let i = 0, j = k * m; i < m; i++, j++) if (!full[i] && (sc[j] > bv || bj < 0)) { bv = sc[j]; bj = j; }
      }
      const k = (bj / m) | 0, i = bj - k * m;
      L[i].p = P.h[k]; full[i] = used[k] = 1;
    }
  }
  L.forEach(x => {
    const p = x.p;
    if (!p) return;
    x.fit = fit(p, x.sl);
    x.off = (1 - x.fit) * 35;
    x.hp = x.fit < .85;
    // p.mor et p.fit existent pour nos joueurs (own()) ; sinon le calcul donne NaN comme l'original
    x.e = p.r - x.off + (me ? (p.mor! - 60) / 15 - Math.max(0, 85 - p.fit!) / 4 : 0);
  });
  return L;
}

/**
 * Meilleur onze pour un système : chaque joueur disponible est essayé sur chaque case,
 * puis les meilleures paires (note − pénalité hors poste) sont retenues.
 * me = notre club : la forme physique et le moral comptent, et forced (joueur imposé) passe en priorité.
 */
export function bestXI(sq: Player[], f: Formation | string, me = false, forced: string | null = null): XISlot[] {
  return assign(pool(sq, me, forced), f, me);
}

/** Ce dont le calcul de style a besoin : une case de composition ou un joueur sur le terrain en match */
export type SlotLike = Pick<XISlot, 'p' | 'sl' | 'pos'>;

/** Score brut d'adéquation d'un onze à un style (attributs recherchés et affinité avec le système) */
export function styleRaw(L: SlotLike[], sty: StyleKey | string, f: Formation | string): number {
  const S = STYL[sty as StyleKey];
  if (!S) return 0;
  const out = L.filter(x => x.p && x.sl !== 'GB');
  if (!out.length) return 0;
  const base = out.reduce((a, x) => a + x.p!.r, 0) / out.length;
  const sel = (k: string, x: SlotLike) => k === '*' || (k === 'W' ? ['DG', 'DD', 'MG', 'MD', 'AG', 'AD'].includes(x.sl) : k.length === 1 ? x.pos === k : x.sl === k);
  let t = 0, w = 0;
  S.k.forEach(([k, a, wt]) => {
    const g = out.filter(x => sel(k, x));
    t += wt * (g.length ? g.reduce((s2, x) => s2 + atv(x.p!, a), 0) / g.length - base : -8);
    w += wt;
  });
  return t / w + ((S.syn || {})[f as Formation] || 0) * 3;
}
/** Adéquation au style, de −1 (contre-nature) à +1 (idéal) */
export const styleFit = (L: SlotLike[], sty: StyleKey | string, f: Formation | string): number =>
  cl((styleRaw(L, sty, f) - (STC[sty as StyleKey] || 0)) / 5, -1, 1);
export const fitPct = (v: number): number => Math.round(cl(50 + v * 50, 0, 100));
/** Note moyenne effective du onze */
export const avgE = (L: XISlot[]): number => L.reduce((a, x) => a + x.e, 0) / 11;

/** Système choisi par un entraîneur (null s'il est trop limité tactiquement : il garde le sien) */
export function chooseForm(sq: Player[], tac: number, sty?: StyleKey | string | null): Formation | null {
  if (tac < 58) return null;
  let b: Formation | null = null, bv = -1e9;
  const P = pool(sq, false, null);   // l'adéquation de chaque joueur à chaque poste sert aux 8 systèmes
  FORMATIONS.forEach(f => {
    const L = assign(P, f, false), v = avgE(L) + (sty ? styleFit(L, sty, f) * 2.5 : 0);
    if (v > bv) { bv = v; b = f; }
  });
  return b;
}
/** Style appliqué : un bon tacticien (≥ 72) l'adapte à son effectif, sinon il garde sa préférence */
export function chooseSty(sq: Player[], f: Formation | string, tac: number, pref: StyleKey): StyleKey {
  if (tac < 72) return pref;
  const L = bestXI(sq, f, false);
  let b = pref, bv = styleFit(L, pref, f) + .15;
  STYLES.forEach(k => {
    const v = styleFit(L, k, f);
    if (v > bv) { bv = v; b = k; }
  });
  return b;
}

/** Force d'un club IA (complète son système et son style s'ils manquent) */
export function clubStr(c: Club): number {
  const f = FS[c.f] ? c.f : (c.f = '4-4-2');
  if (!c.sty) c.sty = pick(STYLES);
  const L = bestXI(c.sq, f, false);
  return Math.round((avgE(L) + (c.tac - 50) * .08 + styleFit(L, c.sty, f) * 1.5) * 10) / 10;
}
