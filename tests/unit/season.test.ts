import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import { DIV, LVL } from '../../src/data/football.ts';
import type { Club, DivIndex, GameState, Player } from '../../src/types.ts';
import { genClub, newName } from '../../src/world/clubs.ts';
import { rec, table } from '../../src/season/standings.ts';
import { ageP, aiFill, aiRoll, worldMoves } from '../../src/season/offseason.ts';
import { gameHarness } from './game.ts';

const { L, snapshots, same } = gameHarness(['ageP', 'aiFill', 'aiRoll', 'worldMoves', 'table', 'rec', 'genClub', 'newName']);

// 2 mondes, photographiés en cours de saison (classements partiels, effectifs complets)
const SNAPS = [...snapshots(21, 1000, 70, g => g.tab && g.L), ...snapshots(22, 1000, 70, g => g.tab && g.L)];

/** Montées et descentes d'après le classement du moment : 2 montées et 3 descentes en L3, 2 et 2 en L2, 2 descentes en L1 */
function withMoves(g: GameState): GameState {
  const h: GameState = plain(g);
  // clubs de chaque division (actuelle) rangés selon le classement, qui peut dater de la saison précédente
  const ids = [0, 1, 2].map(d => { const rk = table(h, d).map(t => t.id), pos = (x: string) => (rk.indexOf(x) + 99) % 100;
    return [...h.L[d]].sort((x, y) => pos(x) - pos(y)); });
  h.mv = { up: [ids[0].slice(0, 2), ids[1].slice(0, 2), []], down: [ids[0].slice(-3), ids[1].slice(-2), ids[2].slice(-2)] };
  return h;
}

describe('Saison : identique à l’original, sur des parties réelles', { timeout: 60_000 }, () => {
  it(`assez de photos (${SNAPS.length})`, () => expect(SNAPS.length).toBeGreaterThanOrEqual(20));

  it('vieillissement de tous les joueurs du monde (jeunes, confirmés, vétérans)', () => {
    SNAPS.slice(0, 6).forEach((g, i) => {
      const players = Object.values(g.clubs).flatMap(c => c.sq);
      const [b, a] = same(g, 10 + i,
        G => Object.values(G.clubs as Record<string, Club>).flatMap(c => c.sq).map((p, k) => [L.ageP(p, k % 2, 30 + k % 50, k % 4), p]),
        G => Object.values(G.clubs).flatMap(c => c.sq).map((p, k) => [ageP(p, k % 2, 30 + k % 50, k % 4), p]), false);
      expect(b).toEqual(a);
      expect(new Set(players.map(p => p.age)).size).toBeGreaterThan(15);
    });
  });

  it('création de clubs (3 divisions, rang imposé ou au hasard, nom imposé ou tiré)', () => {
    SNAPS.forEach((g, i) => {
      const args: [DivIndex, string | null, number | null][] = [[0, null, null], [1, null, .3], [2, 'Racing Test', null], [0, null, .6]];
      const [b, a] = same(g, 20 + i, () => args.map(x => L.genClub(...x)), G => args.map(x => genClub(G, ...x)));
      expect(b).toEqual(a);
      const [b2, a2] = same(g, 30 + i, () => [L.newName(), L.newName()], G => [newName(G), newName(G)]);
      expect(b2).toEqual(a2);
    });
  });

  it('effectifs complétés (clubs amputés de 4 à 12 joueurs)', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g);
      Object.values(h.clubs).forEach((c, k) => { c.sq = c.sq.slice(0, 10 + k % 9); if (k % 3 === 0) delete c.bt; });
      const [b, a] = same(h, 40 + i,
        G => Object.values(G.clubs as Record<string, Club>).forEach(c => L.aiFill(c, 22)),
        G => Object.values(G.clubs).forEach(c => aiFill(c, 22)));
      expect(b).toEqual(a);
    });
  });

  it('intersaison des clubs IA (vieillissement, contrats, jeunes, budgets, force)', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g);
      // des clubs fraîchement promus ou sans rang budgétaire, comme après une montée
      Object.values(h.clubs).forEach((c, k) => { if (k % 7 === 0) delete c.bt; if (k % 7 === 1) c.bdiv = Math.max(0, c.div - 1); });
      if (i % 4 === 3) delete h.tab;
      const [b, a] = same(h, 50 + i, () => L.aiRoll(), G => aiRoll(G));
      expect(b).toEqual(a);
    });
  });

  it('montées, descentes et nouveaux clubs de Ligue 3 (notre club compris)', () => {
    SNAPS.forEach((g, i) => {
      const [b, a] = same(withMoves(g), 60 + i, () => L.worldMoves(), G => worldMoves(G));
      expect(b).toEqual(a);
    });
  });

  it('classements', () => {
    SNAPS.forEach((g, i) => {
      const [b, a] = same(g, 1, () => [0, 1, 2].map(L.table), G => [0, 1, 2].map(d => table(G, d)), false);
      expect(b).toEqual(a);
      const ids = g.L[i % 3];
      const [b2, a2] = same(g, 1, G => { [[0, 1, 2, 2], [2, 3, 0, 1], [4, 5, 1, 1]].forEach(([x, y, u, v]) => L.rec(G.tab[i % 3], ids[x], ids[y], u, v)); },
        G => { [[0, 1, 2, 2], [2, 3, 0, 1], [4, 5, 1, 1]].forEach(([x, y, u, v]) => rec(G.tab![i % 3], ids[x], ids[y], u, v)); });
      expect(b2).toEqual(a2);
    });
  });
});

describe('Saison : règles (sens)', () => {
  const g0 = SNAPS[SNAPS.length - 1];
  const mk = (age: number, r: number, pot: number): Player => ({ id: 'x', n: 'X', pos: 'M', r, age, pot, ct: 1, nat: 'FRA', w: 0 });
  const avgDelta = (age: number, coachJ = 50, train = 1) => {
    setRandom(srng(3)); let s = 0;
    for (let i = 0; i < 2000; i++) s += ageP(mk(age - 1, 60, 90), 0, coachJ, train);
    setRandom(Math.random); return s / 2000;
  };
  it('les jeunes progressent, les trentenaires déclinent, plus vite après 33 ans', () => {
    expect(avgDelta(19)).toBeGreaterThan(2.5);
    expect(avgDelta(23)).toBeGreaterThan(1);
    expect(Math.abs(avgDelta(27))).toBeLessThan(.2);
    expect(avgDelta(31)).toBeLessThan(-.7);
    expect(avgDelta(34)).toBeLessThan(avgDelta(31));
  });
  it('un bon entraîneur des jeunes et un bon centre d’entraînement accélèrent la progression', () => {
    expect(avgDelta(19, 90, 3)).toBeGreaterThan(avgDelta(19, 30, 0) + 1);
  });
  it('un jeune ne dépasse jamais son potentiel', () => {
    setRandom(srng(4));
    for (let i = 0; i < 500; i++) { const p = mk(17, 70, 72); ageP(p, 0, 90, 3); expect(p.r).toBeLessThanOrEqual(72); }
    setRandom(Math.random);
  });
  it('après l’intersaison : au moins 22 joueurs par club (2 jeunes de plus au maximum au-delà), budgets dans la fourchette de la division, budgets dans la fourchette de la division, joueurs libres limités', () => {
    for (const g of SNAPS.slice(0, 10)) {
      const h: GameState = plain(g), n0 = Object.fromEntries(Object.values(h.clubs).map(c => [c.id, c.sq.length]));
      setRandom(srng(5)); aiRoll(h); setRandom(Math.random);
      for (const c of Object.values(h.clubs)) {
        expect(c.sq.length).toBeGreaterThanOrEqual(22);
        expect(c.sq.length).toBeLessThanOrEqual(Math.max(22, n0[c.id] + 2));
        const [lo, hi] = DIV[c.div].bud;
        expect(c.bud).toBeGreaterThanOrEqual(lo * .7 - 1e5); expect(c.bud).toBeLessThanOrEqual(hi * 1.2 + 1e5);
        expect(c.sq.every(p => p.lo || p.age < 36)).toBe(true);
      }
      expect(h.free.length).toBeLessThanOrEqual(70);
      expect(h.free.every(p => p.age < 35)).toBe(true);
    }
  });
  it('les jeunes recrutés par les clubs IA ont 18 ans et un niveau sous celui de la division', () => {
    const h: GameState = plain(g0); setRandom(srng(6));
    const before = new Set(Object.values(h.clubs).flatMap(c => c.sq.map(p => p.id)));
    aiRoll(h); setRandom(Math.random);
    const kids = Object.values(h.clubs).flatMap(c => c.sq.filter(p => !before.has(p.id) && p.age === 18).map(p => [c.div, p.r] as const));
    expect(kids.length).toBeGreaterThanOrEqual(2 * Object.keys(h.clubs).length);
    kids.forEach(([d, r]) => expect(r).toBeLessThan(LVL[d]));
  });
  it('après montées et descentes : 18 clubs par division, chacun dans la bonne division', () => {
    for (const g of SNAPS) {
      const h = withMoves(g), inPro = h.L.flat().includes('ME'); setRandom(srng(7)); worldMoves(h); setRandom(Math.random);
      h.L.forEach((l, d) => {
        expect(l).toHaveLength(18);
        l.forEach(id => { if (id !== 'ME') expect(h.clubs[id].div).toBe(d); });
      });
      // notre club (absent s'il joue en National 2) quitte les divisions pros s'il descend de Ligue 3
      expect(h.L.flat().filter(x => x === 'ME')).toHaveLength(inPro && !h.mv!.down[0].includes('ME') ? 1 : 0);
    }
  });
  it('classement : 3 points la victoire, puis différence de buts', () => {
    const t: any = { a: { P: 0, W: 0, D: 0, L: 0, F: 0, A: 0, pts: 0 }, b: { P: 0, W: 0, D: 0, L: 0, F: 0, A: 0, pts: 0 }, c: { P: 0, W: 0, D: 0, L: 0, F: 0, A: 0, pts: 0 } };
    rec(t, 'a', 'b', 1, 0); rec(t, 'c', 'b', 3, 0); rec(t, 'a', 'c', 1, 1);
    const g = { tab: [t] } as unknown as GameState;
    expect(table(g, 0).map(x => [x.id, x.pts])).toEqual([['c', 4], ['a', 4], ['b', 0]]);
  });
});
