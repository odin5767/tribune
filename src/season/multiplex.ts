// Multiplex de la dernière journée de championnat : pendant notre match en direct, les autres matchs de la division et le
// classement minute par minute (montée, play-offs, barrage, descente). Les résultats sont ceux de la journée, déjà joués ;
// les minutes des buts des autres matchs sont tirées d'un générateur propre au match (aucun tirage de la partie : le jeu
// est le même avec ou sans multiplex).
import type { GameState } from '../types.ts';
import { hsh, srng } from '../util/random.ts';
import { clubName } from '../world/ourclub.ts';

/** Un match de la journée (a reçoit b) ; ga, gb : minutes des buts ; me : le nôtre */
export interface MxMatch { a: string; b: string; an: string; bn: string; ga: number[]; gb: number[]; me?: 1 }
/** Classement avant la journée (dans l'ordre), division et matchs */
export interface Multiplex { d: number; rows: { id: string; n: string; pts: number; F: number; A: number }[]; res: MxMatch[] }

/** Les minutes de n buts, tirées d'un générateur propre au match */
function minutes(key: string, n: number): number[] {
  const r = srng(hsh(key));
  return Array.from({ length: n }, () => 1 + Math.floor(r() * 90)).sort((x, y) => x - y);
}

/**
 * Le multiplex d'une journée : rows, classement avant la journée (copie) ; res, ses résultats [a, b, x, y].
 * Nos buts gardent leurs minutes du moteur (ours : minutes des buts de a, puis de b).
 */
export function multiplex(g: GameState, d: number, rows: Multiplex['rows'], res: [string, string, number, number][], ours: [number[], number[]] | null): Multiplex {
  return {
    d, rows,
    res: res.map(([a, b, x, y]) => {
      const me = a === 'ME' || b === 'ME', n = (id: string) => (id === 'ME' ? g.club.name : clubName(g, id) || id);
      return { a, b, an: n(a), bn: n(b), ...(me && ours ? { ga: ours[0], gb: ours[1], me: 1 as const }
        : { ga: minutes(`${g.year}|${a}|${b}|a`, x), gb: minutes(`${g.year}|${a}|${b}|b`, y) }) };
    }),
  };
}

/** Zone d'un rang (0 = premier) : montée, play-offs, barrage, descente (comme le classement de l'onglet Compétitions) */
export const zone = (d: number, i: number): string =>
  d === 2 ? (i < 3 ? 'up' : i === 15 ? 'mid' : i >= 16 ? 'dn' : '') : d === 1 ? (i < 2 ? 'up' : i < 5 ? 'mid' : i === 15 ? 'midd' : i >= 16 ? 'dn' : '') : (i < 2 ? 'up' : i < 6 ? 'mid' : i >= 15 ? 'dn' : '');

/** Ce que montre le multiplex à la minute m : scores (but récent marqué), classement en direct et mouvements */
export function multiplexVue(mx: Multiplex, m: number) {
  const pts: Record<string, { pts: number; F: number; A: number }> = {};
  mx.rows.forEach(r => { pts[r.id] = { pts: r.pts, F: r.F, A: r.A }; });
  const matches = mx.res.map(x => {
    const a = x.ga.filter(t => t <= m).length, b = x.gb.filter(t => t <= m).length;
    const A = pts[x.a], B = pts[x.b];
    if (A && B) {
      A.F += a; A.A += b; B.F += b; B.A += a;
      if (a > b) A.pts += 3; else if (b > a) B.pts += 3; else { A.pts++; B.pts++; }
    }
    const goal = [...x.ga, ...x.gb].some(t => t <= m && m - t < 3);
    return { h: x.an, a: x.bn, x: a, y: b, me: !!x.me, goal };
  }).sort((p, q) => Number(q.me) - Number(p.me));
  const before = new Map(mx.rows.map((r, i) => [r.id, i]));
  const rows = mx.rows.map(r => ({ id: r.id, n: r.n, ...pts[r.id] }))
    .sort((p, q) => q.pts - p.pts || (q.F - q.A) - (p.F - p.A) || q.F - p.F)
    .map((r, i) => {
      const dv = before.get(r.id)! - i;
      return { rk: i + 1, n: r.n, pts: r.pts, diff: (r.F - r.A > 0 ? '+' : '') + (r.F - r.A), me: r.id === 'ME', cls: zone(mx.d, i), mv: dv > 0 ? '▲' : dv < 0 ? '▼' : '' };
    });
  const i = rows.findIndex(r => r.me);
  return { matches, rows, etat: i < 0 ? '' : `en direct : ${i + 1}${i ? 'e' : 'er'} · ${ZL[mx.d][rows[i].cls] || 'ventre mou'}` };
}

/** Libellé des zones, par division */
const ZL: Record<string, string>[] = [
  { up: 'montée directe', mid: 'play-offs', dn: 'relégation en National 2' },
  { up: 'montée directe', mid: 'play-offs', midd: 'barrage', dn: 'relégation' },
  { up: 'Ligue des champions', mid: 'barrage', dn: 'relégation' },
];
