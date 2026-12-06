// Play-offs et barrages simulés d'un coup, et saison du monde jouée sans nous (pendant notre National 2).
// Portage fidèle de sim.js (sOf, duel, playoffs) et season.js (worldFast), même ordre de tirages au hasard.
// Les barrages joués journée par journée pendant NOTRE saison (playPO) passent par notre match en direct :
// ils seront portés avec le calendrier.
import type { GameState } from '../types.ts';
import { shuffle } from '../util/random.ts';
import { clubName, str } from '../world/ourclub.ts';
import { aiWindow } from '../world/transfers.ts';
import { aiM, pens, rr } from './fastmatch.ts';
import { aiRoll, worldMoves } from './offseason.ts';
import { rec, table } from './standings.ts';

/** Force d'un club (« ME » = notre club) */
export const sOf = (g: GameState, id: string): number => (id === 'ME' ? str(g) : g.clubs[id].s);

/**
 * Confrontation a contre b, sur un match (chez a) ou en aller-retour (aller chez b) ; tirs au but en cas d'égalité.
 * Renvoie le vainqueur. Si notre club joue, la ligne de résultat va dans le bilan de saison (g.poRes).
 * Nos propres matchs passent par le match en direct, pas encore porté : ils sont refusés ici.
 */
export function duel(g: GameState, a: string, b: string, two: boolean, label: string): string {
  const isMe = a === 'ME' || b === 'ME';
  let x = 0, y = 0;
  const one = (h: string, aw: string): [number, number] => {
    if (h === 'ME' || aw === 'ME') throw new Error('duel : nos matchs (ourMatch) ne sont pas encore portés en TypeScript');
    return aiM(g, h, aw);
  };
  if (two) { const [p, q] = one(b, a); const [r, s] = one(a, b); x = q + r; y = p + s; }
  else { const [p, q] = one(a, b); x = p; y = q; }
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
  worldMoves(g);
  aiRoll(g);
  aiWindow(g);
}
