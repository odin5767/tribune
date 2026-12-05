// Composition : meilleur onze, adéquation au style de jeu, choix du système et du style, force d'un club.
// Portage fidèle de src/legacy/core.js (vérifié par tests/unit/lineup.test.ts).
import type { Club, Formation, Player, Role, StyleKey, XISlot } from '../types.ts';
import { FORMATIONS, FS, ROLES, STC, STYL, STYLES } from '../data/football.ts';
import { atv, fit } from './players.ts';
import { cl, pick } from '../util/random.ts';

/**
 * Meilleur onze pour un système : chaque joueur disponible est essayé sur chaque case,
 * puis les meilleures paires (note − pénalité hors poste) sont retenues.
 * me = notre club : la forme physique et le moral comptent, et forced (joueur imposé) passe en priorité.
 */
export function bestXI(sq: Player[], f: Formation | string, me = false, forced: string | null = null): XISlot[] {
  const SL = (FS[f as Formation] || FS['4-4-2']).flat();
  const h = sq.filter(p => !p.inj && !p.sus && !p.lo);
  const L: XISlot[] = SL.map(sl => ({ sl, pos: ROLES[sl][0], p: null, fit: 0, off: 0, e: 35 }));
  const used = new Set<string>();
  const score = (p: Player) => p.r - (me ? Math.max(0, 85 - (p.fit ?? 100)) / 2.5 : 0) + (me && forced === p.id ? 50 : 0);
  const pr: [number, number, Player][] = [];
  h.forEach(p => {
    // Adéquation retenue par poste : deux cases DC donnent forcément le même résultat
    const b = score(p), fc: Partial<Record<Role, number>> = {};
    L.forEach((x, i) => {
      const f = (fc[x.sl] ??= fit(p, x.sl));
      pr.push([b - (1 - f) * 35, i, p]);
    });
  });
  pr.sort((a, b) => b[0] - a[0]);
  for (const [, i, p] of pr) {
    if (L[i].p || used.has(p.id)) continue;
    L[i].p = p;
    used.add(p.id);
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
  FORMATIONS.forEach(f => {
    const L = bestXI(sq, f, false), v = avgE(L) + (sty ? styleFit(L, sty, f) * 2.5 : 0);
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
