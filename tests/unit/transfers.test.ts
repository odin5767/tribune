import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import { DIV } from '../../src/data/football.ts';
import type { GameState, Player } from '../../src/types.ts';
import { val } from '../../src/world/players.ts';
import { aiWindow, buyerFor, findP, removeP, transferOut } from '../../src/world/transfers.ts';
import { gameHarness } from './game.ts';

// Crochet : photo de la partie juste avant chaque fenêtre de transferts des clubs IA (été, hiver, National 2)
const HOOK = 'const __aw=aiWindow;var __wins=[];aiWindow=function(){__wins.push(JSON.parse(JSON.stringify(G)));return __aw()};'
  + 'function __takeWins(){const e=__wins;__wins=[];return e}';
const { game, L, same } = gameHarness(['aiWindow', 'findP', 'removeP', 'buyerFor', 'transferOut', '__takeWins'], HOOK);

function windows(seed: number, steps: number): GameState[] {
  game.setRandom(srng(seed)); game.setG(null);
  for (let i = 0; i < steps; i++) if (game.L.botStep() === 'over') game.setG(null);
  return game.L.__takeWins();
}
const BASE = [...windows(41, 700), ...windows(42, 700)];

/**
 * Situations rares ajoutées : clubs à plus de 28 joueurs ou à moins de 20, club sans style,
 * pourcentages à la revente sur des joueurs des clubs IA, budgets très riches ou très pauvres.
 */
function variant(g: GameState, i: number): GameState {
  const h: GameState = plain(g), cs = Object.values(h.clubs);
  const big = cs[i % cs.length], small = cs[(i + 7) % cs.length], other = cs[(i + 13) % cs.length];
  for (let k = 0; k < 4; k++) big.sq.push({ ...plain(big.sq[k]), id: `x${i}-${k}` });
  small.sq = small.sq.slice(0, 17);
  delete other.sty;
  h.sellon = cs.slice(0, 20).map(c => ({ id: c.sq[0].id, n: c.sq[0].n, pct: .15 }));
  cs.forEach((c, k) => { if (k % 9 === 0) c.bud *= 5; if (k % 11 === 0) c.bud *= .2; });
  return h;
}
const SNAPS = [...BASE, ...BASE.map(variant)];

describe('Mercato IA : identique à l’original', { timeout: 180_000 }, () => {
  it(`assez de fenêtres réelles (${BASE.length})`, () => expect(BASE.length).toBeGreaterThanOrEqual(6));

  it('fenêtre de transferts des clubs IA', () => {
    let resale = 0;
    SNAPS.forEach((g, i) => {
      const [b, a] = same(g, 800 + i, () => L.aiWindow(), G => aiWindow(G));
      expect(b).toEqual(a);
      if ((b as [unknown, GameState])[1].cash !== g.cash) resale++;
    });
    expect(resale).toBeGreaterThan(0); // le pourcentage à la revente a bien été versé au moins une fois
  });

  it('trouver, retirer un joueur ; trouver un acheteur', () => {
    // (la toute première fenêtre a lieu à la création de la partie : ni effectif ni joueurs à l’étranger)
    SNAPS.filter(g => g.sq.length && g.abroad).forEach((g, i) => {
      const c = Object.values(g.clubs)[i % 10], p = c.sq[1], f = g.free[0];
      const ab = g.abroad[0];
      const [b, a] = same(g, 900 + i,
        G => [L.findP(c.id, p.id), f && L.findP('FREE', f.id), ab && L.findP('ABR', ab.id), L.findP('nulle-part', 'x'), L.findP(c.id, 'x'),
          L.buyerFor(G.sq[i % G.sq.length], i % 3), L.buyerFor(G.sq[0], 2),
          L.removeP(c.id, L.findP(c.id, p.id)), f && L.removeP('FREE', L.findP('FREE', f.id)), ab && L.removeP('ABR', L.findP('ABR', ab.id))],
        G => [findP(G, c.id, p.id), f && findP(G, 'FREE', f.id), ab && findP(G, 'ABR', ab.id), findP(G, 'nulle-part', 'x'), findP(G, c.id, 'x'),
          buyerFor(G, G.sq[i % G.sq.length], i % 3), buyerFor(G, G.sq[0], 2),
          removeP(G, c.id, findP(G, c.id, p.id)!), f && removeP(G, 'FREE', findP(G, 'FREE', f.id)!), ab && removeP(G, 'ABR', findP(G, 'ABR', ab.id)!)]);
      expect(b).toEqual(a);
    });
  });

  it('acheteur pour des centaines de joueurs (toutes valeurs, toutes divisions minimales)', () => {
    SNAPS.filter(g => g.sq.length).slice(0, 8).forEach((g, i) => {
      const ids = [...Object.values(g.clubs).slice(0, 8).flatMap(c => c.sq), ...g.sq].map(p => p.id);
      const all = (G: any) => [...Object.values(G.clubs as Record<string, { sq: Player[] }>).flatMap(c => c.sq), ...G.sq] as Player[];
      const [b, a] = same(g, 990 + i,
        G => ids.map((id, k) => L.buyerFor(all(G).find(p => p.id === id), k % 3)?.id ?? null),
        G => ids.map((id, k) => buyerFor(G, all(G).find(p => p.id === id)!, k % 3)?.id ?? null), false);
      expect(b).toEqual(a);
    });
  });

  it('vente d’un de nos joueurs (club IA ou étranger, jeune ou non, joueur imposé)', () => {
    SNAPS.filter(g => g.sq.length).forEach((g, i) => {
      const h: GameState = plain(g), p = h.sq[i % h.sq.length];
      if (i % 2) p.age = 21; if (i % 3 === 0) h.forced = p.id; p.tm = 90 * (i % 2);
      const buyer = i % 4 === 3 ? null : Object.keys(h.clubs)[i % 30];
      const fee = [0, 2.5e5, 3e6, 1.2e7][i % 4];
      const [b, a] = same(h, 950 + i,
        G => L.transferOut(G.sq.find((x: Player) => x.id === p.id), fee, buyer && G.clubs[buyer]),
        G => transferOut(G, G.sq.find(x => x.id === p.id)!, fee, buyer ? G.clubs[buyer] : null));
      expect(b).toEqual(a);
    });
  });
});

describe('Mercato IA : règles (sens)', { timeout: 120_000 }, () => {
  const run = (g: GameState, seed: number) => { const h: GameState = plain(g); setRandom(srng(seed)); aiWindow(h); setRandom(Math.random); return h; };
  it('après la fenêtre : 28 joueurs au plus, personne dans deux clubs, aucun joueur inventé, listes limitées', () => {
    SNAPS.forEach((g, i) => {
      const h = run(g, i);
      const before = new Set([...Object.values(g.clubs).flatMap(c => c.sq.map(p => p.id)), ...g.free.map(p => p.id)]);
      const after = [...Object.values(h.clubs).flatMap(c => c.sq.map(p => p.id)), ...h.free.map(p => p.id)];
      expect(new Set(after).size).toBe(after.length);
      after.forEach(id => expect(before.has(id)).toBe(true));
      Object.values(h.clubs).forEach(c => expect(c.sq.length).toBeLessThanOrEqual(28 + 4));
      expect(h.free.length).toBeLessThanOrEqual(60);
      expect(h.news.length).toBeLessThanOrEqual(30);
    });
  });
  it('les recrues ont 31 ans au plus et coûtent au plus 12 % du budget de l’acheteur au moment de l’achat', () => {
    SNAPS.forEach((g, i) => {
      const h = run(g, i);
      const was = new Map<string, string>();
      Object.values(g.clubs).forEach(c => c.sq.forEach(p => was.set(p.id, c.id)));
      g.free.forEach(p => was.set(p.id, 'FREE'));
      for (const c of Object.values(h.clubs)) {
        // budget au moment d'un achat ≤ budget final + tous les achats de la fenêtre (les ventes ont pu l'augmenter avant)
        const buys = c.sq.filter(p => was.get(p.id) !== c.id && was.get(p.id) !== undefined);
        const paid = buys.filter(p => was.get(p.id) !== 'FREE').reduce((a, p) => a + val(p) * 1.1, 0);
        for (const p of buys) {
          expect(p.age).toBeLessThanOrEqual(31);
          if (was.get(p.id) !== 'FREE') expect(val(p) * 1.1).toBeLessThanOrEqual((c.bud + paid) * .12 + 1);
        }
      }
    });
  });
  it('une vente : 45 % encaissés tout de suite (50 % moins 5 % d’agent), 50 % la saison suivante', () => {
    const h: GameState = plain(BASE[0]), p = h.sq[0], c0 = h.cash, r0 = h.recv.length;
    setRandom(srng(1)); transferOut(h, p, 2e6, null); setRandom(Math.random);
    expect(h.cash - c0).toBeCloseTo(.9e6, 6);
    expect(h.recv).toHaveLength(r0 + 1);
    expect(h.recv.at(-1)!.amt).toBe(1e6);
    expect(h.sq.includes(p)).toBe(false);
  });
  it('un acheteur peut payer (15 % de son budget ≥ 90 % de la valeur) et a de la place', () => {
    for (const g of BASE) for (const p of g.sq.slice(0, 8)) {
      setRandom(srng(2)); const c = buyerFor(g, p, 0); setRandom(Math.random);
      if (c) { expect(c.bud * .15).toBeGreaterThanOrEqual(val(p) * .9); expect(c.sq.length).toBeLessThan(28); }
    }
    expect(DIV.length).toBe(3);
  });
});
