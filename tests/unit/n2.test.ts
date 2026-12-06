import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { aiM, pens, play, pois, rr } from '../../src/season/fastmatch.ts';
import { duel, playoffs, sOf, worldFast } from '../../src/season/playoffs.ts';
import { n2Season } from '../../src/season/seasonEnd.ts';
import { str, xi, xiAvg } from '../../src/world/ourclub.ts';
import { table } from '../../src/season/standings.ts';
import { gameHarness } from './game.ts';

// Crochet : photo de la partie juste avant chaque saison en National 2
const HOOK = 'const __n2=n2Season;var __n2s=[];n2Season=function(){__n2s.push(JSON.parse(JSON.stringify(G)));return __n2()};'
  + 'function __takeN2(){const e=__n2s;__n2s=[];return e}';
const { game, L, same } = gameHarness(['pois', 'play', 'aiM', 'pens', 'rr', 'duel', 'playoffs', 'sOf', 'worldFast', 'n2Season',
  'xi', 'xiAvg', 'str', '__takeN2'], HOOK);

function n2s(seed: number, steps: number): GameState[] {
  game.setRandom(srng(seed)); game.setG(null);
  for (let i = 0; i < steps; i++) if (game.L.botStep() === 'over') game.setG(null);
  return game.L.__takeN2();
}
const BASE = [...n2s(51, 900), ...n2s(52, 900)].slice(0, 10);
/**
 * Variantes : effectif fort (remontée) ou faible (milieu de classement), salaires autour du seuil des clauses
 * de relégation (150 k€), actionnaires à bout, effectif réduit ; des supporters (le bot passif en a souvent 0).
 */
function variant(g: GameState, i: number): GameState {
  const h: GameState = plain(g);
  h.supp = 10 + 12 * (i % 6);
  if (i % 4 === 0) h.sq.forEach(p => { p.r += i % 8 ? 15 : -15; });
  if (i % 4 === 1) h.sq.forEach((p, k) => { if (k % 2) p.w = [4e5, 150500, 149500][k % 3]; });
  if (i % 4 === 2) h.sq.forEach(p => { p.r -= 8; });
  if (i % 4 === 2) h.actio = 4;
  if (i % 4 === 3) h.sq = h.sq.slice(0, 12);
  return h;
}
const SNAPS = [...BASE, ...BASE.map(variant)];

describe('National 2, barrages, matchs rapides : identiques à l’original', { timeout: 300_000 }, () => {
  it(`assez de saisons en National 2 réelles (${BASE.length})`, () => expect(BASE.length).toBeGreaterThanOrEqual(6));

  it('buts (Poisson), score d’un match, tirs au but, calendrier aller-retour', () => {
    const [b, a] = same(BASE[0], 1,
      () => [[.2, 1, 2.5, 4.2].map(l => Array.from({ length: 50 }, () => L.pois(l))),
        [[60, 60, 0], [75, 55, 2.5], [50, 80, 2.5]].map(([x, y, h]) => Array.from({ length: 50 }, () => L.play(x, y, h))),
        Array.from({ length: 6000 }, (_, k) => L.pens(60 + k % 15, 67 - k % 13)), [4, 6, 18, 20].map(n => L.rr(n))],
      () => [[.2, 1, 2.5, 4.2].map(l => Array.from({ length: 50 }, () => pois(l))),
        [[60, 60, 0], [75, 55, 2.5], [50, 80, 2.5]].map(([x, y, h]) => Array.from({ length: 50 }, () => play(x, y, h))),
        Array.from({ length: 6000 }, (_, k) => pens(60 + k % 15, 67 - k % 13)), [4, 6, 18, 20].map(n => rr(n))], false);
    expect(b).toEqual(a);
  });

  it('matchs IA, force de notre club et de notre onze', () => {
    SNAPS.forEach((g, i) => {
      const ids = Object.keys(g.clubs);
      const [b, a] = same(g, 10 + i,
        () => [ids.slice(0, 20).map((id, k) => L.aiM(id, ids[k + 1])), ids.slice(0, 5).map(L.sOf), L.sOf('ME'), L.str(), L.xiAvg(), L.xi().map((x: any) => [x.sl, x.p?.id, x.e])],
        G => [ids.slice(0, 20).map((id, k) => aiM(G, id, ids[k + 1])), ids.slice(0, 5).map(id => sOf(G, id)), sOf(G, 'ME'), str(G), xiAvg(G), xi(G).map(x => [x.sl, x.p?.id, x.e])], false);
      expect(b).toEqual(a);
    });
  });

  it('confrontations entre clubs IA (un match, aller-retour)', () => {
    SNAPS.forEach((g, i) => {
      const ids = Object.keys(g.clubs);
      const [b, a] = same(g, 20 + i,
        () => ids.slice(0, 30).map((id, k) => L.duel(id, ids[k + 1], k % 2 === 1, 'Essai')),
        G => ids.slice(0, 30).map((id, k) => duel(G, id, ids[k + 1], k % 2 === 1, 'Essai')));
      expect(b).toEqual(a);
    });
  });

  it('play-offs et barrages d’après des classements joués', () => {
    SNAPS.forEach((g, i) => {
      // un monde avec des classements complets : la saison du monde de l’ancien code, avant ses play-offs
      const h: GameState = plain(g);
      const [b, a] = same(h, 30 + i, () => L.playoffs(), G => playoffs(G));
      expect(b).toEqual(a);
    });
  });

  it('saison du monde sans nous (calendrier, 34 journées, barrages, intersaison, mercato)', () => {
    SNAPS.slice(0, 6).forEach((g, i) => {
      const [b, a] = same(g, 40 + i, () => L.worldFast(), G => worldFast(G));
      expect(b).toEqual(a);
    });
  });

  it('notre saison en National 2 (remontée, échec, clauses, renvoi)', () => {
    const seen = new Set<string>();
    SNAPS.forEach((g, i) => {
      const [b, a] = same(g, 50 + i, () => L.n2Season(), G => n2Season(G));
      expect(b).toEqual(a);
      const h = (b as [unknown, GameState])[1], txt = h.modal!.lines!.join(' ');
      seen.add(h.modal!.k);
      if (txt.includes('Clause de relégation')) seen.add('clause');
    });
    expect([...seen].sort()).toEqual(['clause', 'n2', 'over', 'season']);
  });
});

describe('National 2 et barrages : règles (sens)', { timeout: 120_000 }, () => {
  it('environ 2,5 buts par match à niveau égal, et le plus fort gagne plus souvent', () => {
    setRandom(srng(7));
    let goals = 0, strong = 0, weak = 0;
    for (let i = 0; i < 4000; i++) { const [x, y] = play(65, 65, 2.5); goals += x + y; }
    for (let i = 0; i < 4000; i++) { const [x, y] = play(75, 60, 0); if (x > y) strong++; if (x < y) weak++; }
    setRandom(Math.random);
    expect(goals / 4000).toBeGreaterThan(2.2); expect(goals / 4000).toBeLessThan(2.9);
    expect(strong).toBeGreaterThan(weak * 2);
  });
  it('calendrier : 34 journées, chaque club joue une fois par journée, chaque affiche à l’aller et au retour', () => {
    const f = rr(18);
    expect(f).toHaveLength(34);
    f.forEach(r => { expect(r).toHaveLength(9); expect(new Set(r.flat()).size).toBe(18); });
    const pairs = new Set(f.flat().map(([a, b]) => `${a}-${b}`));
    expect(pairs.size).toBe(18 * 17);
  });
  it('après les barrages : 2 montées directes (+1 par barrage gagné), 18 clubs par division ensuite', () => {
    for (const g of SNAPS.slice(0, 8)) {
      const h: GameState = plain(g); setRandom(srng(3)); worldFast(h); setRandom(Math.random);
      const T = h.final!;
      expect(h.mv!.up[0].slice(0, 2)).toEqual(T[0].slice(0, 2));
      expect(h.mv!.up[1].slice(0, 2)).toEqual(T[1].slice(0, 2));
      expect(h.mv!.down[0]).toEqual(T[0].slice(15));
      expect(h.mv!.up[0].length - 2).toBe(h.mv!.down[1].length - 2);
      expect(h.mv!.up[1].length - 2).toBe(h.mv!.down[2].length - 2);
      h.L.forEach(l => expect(l).toHaveLength(18));
      expect(h.L.flat().includes('ME')).toBe(false);
      expect(table(h, 0)).toHaveLength(18);
    }
  });
  it('National 2 : 18 joueurs au moins après coup, une saison de plus, et seul le premier remonte', () => {
    for (const g of SNAPS) {
      const h: GameState = plain(g); setRandom(srng(4)); n2Season(h); setRandom(Math.random);
      expect(h.season).toBe(g.season + 1);
      const up = h.L[0].includes('ME');
      expect(up).toBe(h.modal!.k === 'season');
      expect(h.hist.at(-1)!.r === 1).toBe(up);
      if (up) expect(h.div).toBe(0);
    }
  });
});
