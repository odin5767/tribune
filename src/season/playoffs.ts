// Play-offs et barrages simulés d'un coup, et saison du monde jouée sans nous (pendant notre National 2).
// Portage fidèle de sim.js (sOf, duel, playoffs) et season.js (worldFast), même ordre de tirages au hasard.
// Et play-offs et barrages joués journée par journée pendant notre saison (poInit, poMatches, poInvolved, playPO).
import { palmares } from './palmares.ts';
import type { GameState } from '../types.ts';
import { shuffle } from '../util/random.ts';
import { clubName, log, str } from '../world/ourclub.ts';
import { ourMatch } from './matchday.ts';
import { aiWindow } from '../world/transfers.ts';
import { aiM, pens, rr } from './fastmatch.ts';
import { aiRoll, worldMoves } from './offseason.ts';
import { rec, table } from './standings.ts';

/** Force d'un club (« ME » = notre club) */
export const sOf = (g: GameState, id: string): number => (id === 'ME' ? str(g) : g.clubs[id].s);

/**
 * Confrontation a contre b, sur un match (chez a) ou en aller-retour (aller chez b) ; tirs au but en cas d'égalité.
 * Renvoie le vainqueur. Si notre club joue, la ligne de résultat va dans le bilan de saison (g.poRes).
 * Nos propres matchs passent par le moteur (ourMatch, type P).
 */
export function duel(g: GameState, a: string, b: string, two: boolean, label: string): string {
  const isMe = a === 'ME' || b === 'ME';
  let x = 0, y = 0;
  const one = (h: string, aw: string, lbl: string): [number, number] => {
    if (h === 'ME' || aw === 'ME') {
      const home = h === 'ME', opp = home ? aw : h;
      const r = ourMatch(g, opp, g.clubs[opp].s, home, 'P', lbl);
      return home ? [r.us, r.th] : [r.th, r.us];
    }
    return aiM(g, h, aw);
  };
  if (two) { const [p, q] = one(b, a, label + ' aller'); const [r, s] = one(a, b, label + ' retour'); x = q + r; y = p + s; }
  else { const [p, q] = one(a, b, label); x = p; y = q; }
  const w = x > y ? a : x < y ? b : (pens(sOf(g, a), sOf(g, b)) ? a : b);
  if (isMe) g.poRes.push(`${label} : ${clubName(g, a)} ${x}-${y} ${clubName(g, b)}${x === y ? ' (t.a.b.)' : ''} → ${w === 'ME' ? '<b>victoire</b>' : 'défaite'}`);
  return w;
}

/**
 * Play-offs et barrages d'après les classements finals, puis montées et descentes (g.mv) :
 * L2 : 3e contre le vainqueur de 4e-5e, puis barrage aller-retour contre le 16e de L1 ;
 * L3 : 3e-6e et 4e-5e, finale, puis barrage aller-retour contre le 16e de L2.
 * 2 montées directes en L3 et L2, descentes : 2 de L1, 2 de L2, 3 de L3 (plus les perdants des barrages).
 */
export function playoffs(g: GameState): void {
  const T = [0, 1, 2].map(d => table(g, d).map(t => t.id));
  g.final = T;
  const l2po = duel(g, T[1][2], duel(g, T[1][3], T[1][4], false, 'Play-off 1 de Ligue 2'), false, 'Play-off 2 de Ligue 2');
  const b1 = duel(g, T[2][15], l2po, true, 'Barrage Ligue 1 / Ligue 2');
  const s1 = duel(g, T[0][2], T[0][5], false, 'Demi-finale play-off Ligue 3'), s2 = duel(g, T[0][3], T[0][4], false, 'Demi-finale play-off Ligue 3');
  const l3po = duel(g, s1, s2, false, 'Finale play-off Ligue 3');
  const b2 = duel(g, T[1][15], l3po, true, 'Barrage Ligue 2 / Ligue 3');
  g.mv = { up: { 1: [T[1][0], T[1][1]], 0: [T[0][0], T[0][1]] }, down: { 2: [T[2][16], T[2][17]], 1: [T[1][16], T[1][17]], 0: [T[0][15], T[0][16], T[0][17]] } };
  if (b1 !== T[2][15]) { g.mv.up[1].push(b1); g.mv.down[2].push(T[2][15]); }
  if (b2 !== T[1][15]) { g.mv.up[0].push(b2); g.mv.down[1].push(T[1][15]); }
}

/**
 * Une saison entière du monde, sans nous (notre club joue en National 2) : calendriers tirés, 34 journées
 * au modèle rapide, play-offs, montées et descentes, intersaison et mercato des clubs IA.
 */
export function worldFast(g: GameState): void {
  g.L.forEach(a => shuffle(a));
  const fx = [0, 1, 2].map(() => rr(18));
  g.tab = [0, 1, 2].map(d => Object.fromEntries(g.L[d].map(id => [id, { P: 0, W: 0, D: 0, L: 0, F: 0, A: 0, pts: 0 }])));
  for (let r = 0; r < 34; r++) for (let d = 0; d < 3; d++) fx[d][r].forEach(([a, b]) => {
    const A = g.L[d][a], B = g.L[d][b], [x, y] = aiM(g, A, B);
    rec(g.tab![d], A, B, x, y);
  });
  g.poRes = [];
  playoffs(g);
  palmares(g);
  worldMoves(g);
  aiRoll(g);
  aiWindow(g);
}

// ---- Play-offs et barrages joués journée par journée pendant notre saison ----

/** Début des play-offs : classements finals figés */
export function poInit(g: GameState): void {
  const T = [0, 1, 2].map(d => table(g, d).map(t => t.id));
  g.final = T;
  g.po = { T, w: {}, leg: {}, res: [] };
  g.poRes = [];
}

/** Ordre d'une finale : le mieux classé reçoit */
export const seed = (g: GameState, a: string, b: string): [string, string] => {
  const T = g.po!.T;
  const ia = T.findIndex(x => x.includes(a)), ib = T.findIndex(x => x.includes(b));
  return T[ia].indexOf(a) <= T[ib].indexOf(b) ? [a, b] : [b, a];
};

/** Matchs du tour k : [clé, domicile, extérieur, libellé]. 1-2 : play-offs, 3 : barrages aller, 4 : retour */
export function poMatches(g: GameState, k: number): [string, string, string, string][] | null {
  if (k === 1 && !g.po) return null;
  const T = g.po!.T, w = g.po!.w;
  if (k === 1) return [['l3a', T[0][2], T[0][5], 'Demi-finale des play-offs de Ligue 3'], ['l3b', T[0][3], T[0][4], 'Demi-finale des play-offs de Ligue 3'], ['l2a', T[1][3], T[1][4], 'Play-off 1 de Ligue 2']];
  if (k === 2) return [['l3f', ...seed(g, w.l3a, w.l3b), 'Finale des play-offs de Ligue 3'], ['l2b', T[1][2], w.l2a, 'Play-off 2 de Ligue 2']];
  if (k === 3) return [['b1', w.l2b, T[2][15], 'Barrage Ligue 1 / Ligue 2, aller'], ['b2', w.l3f, T[1][15], 'Barrage Ligue 2 / Ligue 3, aller']];
  return [['b1', T[2][15], w.l2b, 'Barrage Ligue 1 / Ligue 2, retour'], ['b2', T[1][15], w.l3f, 'Barrage Ligue 2 / Ligue 3, retour']];
}

/** Notre club joue-t-il au tour k ? (au tour 1, d'après les classements du moment) */
export function poInvolved(g: GameState, k: number): boolean {
  if (k === 1) {
    const T = [0, 1].map(d => table(g, d).map(t => t.id));
    return [T[0][2], T[0][3], T[0][4], T[0][5], T[1][3], T[1][4]].includes('ME');
  }
  if (!g.po) return false;
  return poMatches(g, k)!.some(m => m[1] === 'ME' || m[2] === 'ME');
}

/** Un match de play-off (le nôtre au moteur) */
export function poOne(g: GameState, h: string, a: string, label: string): [number, number] {
  if (h === 'ME' || a === 'ME') {
    const home = h === 'ME', opp = home ? a : h;
    const r = ourMatch(g, opp, g.clubs[opp].s, home, 'P', label);
    return home ? [r.us, r.th] : [r.th, r.us];
  }
  return aiM(g, h, a);
}

/**
 * Tour k des play-offs : 1-2 sur un match (tirs au but en cas d'égalité), 3 barrages aller, 4 barrages retour
 * (cumul des deux matchs), puis montées et descentes de la saison (g.mv).
 */
export function playPO(g: GameState, k: number): void {
  if (k === 1) poInit(g);
  if (!g.po) return;
  const P = g.po;
  poMatches(g, k)!.forEach(([key, h, a, label]) => {
    const [x, y] = poOne(g, h, a, label), me = h === 'ME' || a === 'ME';
    let line = `${label} : ${clubName(g, h)} ${x}-${y} ${clubName(g, a)}`;
    if (k <= 2) {
      const w = x > y ? h : x < y ? a : (pens(sOf(g, h), sOf(g, a)) ? h : a);
      if (x === y) { line += ' (t.a.b.)'; if (me) g.last!.tab = w === 'ME' ? 'Qualifié aux tirs au but' : 'Éliminé aux tirs au but'; }
      P.w[key] = w;
      line += ` → ${clubName(g, w)} qualifié`;
      if (me) g.poRes.push(`${label} : ${clubName(g, h)} ${x}-${y} ${clubName(g, a)} → ${w === 'ME' ? '<b>victoire</b>' : 'défaite'}`);
    } else if (k === 3) {
      P.leg[key] = [h, x, y];
      if (me) g.poRes.push(`${label} : ${clubName(g, h)} ${x}-${y} ${clubName(g, a)}`);
    } else {
      const [, x1, y1] = P.leg[key], ta = y1 + x, tb = x1 + y;
      const w = ta > tb ? h : ta < tb ? a : (pens(sOf(g, h), sOf(g, a)) ? h : a);
      line += ` (cumul ${ta}-${tb}${ta === tb ? ', t.a.b.' : ''}) → ${clubName(g, w)} ${key === 'b1' ? 'en Ligue 1' : 'en Ligue 2'}`;
      P.w[key] = w;
      if (me) {
        g.last!.agg = `Cumul : ${h === 'ME' ? ta : tb}-${h === 'ME' ? tb : ta}`;
        g.poRes.push(`${label} : ${clubName(g, h)} ${x}-${y} ${clubName(g, a)}, cumul ${ta}-${tb} → ${w === 'ME' ? '<b>victoire</b>' : 'défaite'}`);
      }
    }
    P.res.push(line);
    if (!me) g.news.unshift(line);
  });
  if (k === 4) {
    const T = P.T;
    g.mv = { up: { 1: [T[1][0], T[1][1]], 0: [T[0][0], T[0][1]] }, down: { 2: [T[2][16], T[2][17]], 1: [T[1][16], T[1][17]], 0: [T[0][15], T[0][16], T[0][17]] } };
    if (P.w.b1 !== T[2][15]) { g.mv.up[1].push(P.w.b1); g.mv.down[2].push(T[2][15]); }
    if (P.w.b2 !== T[1][15]) { g.mv.up[0].push(P.w.b2); g.mv.down[1].push(T[1][15]); }
  }
  log(g, k <= 2 ? `Play-offs, tour ${k} joué.` : k === 3 ? 'Barrages aller joués.' : 'Barrages retour joués : la saison est terminée.');
}
