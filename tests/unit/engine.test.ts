import { describe, expect, it } from 'vitest';
import { engine, oppSide, type SideInput } from '../../src/engine/match.ts';
import { bestXI } from '../../src/world/lineup.ts';
import { genSquad } from '../../src/world/players.ts';
import { STYLES } from '../../src/data/football.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState, StyleKey } from '../../src/types.ts';
import { both, legacy, save } from './helpers.ts';

/** Notre équipe, préparée comme dans ourMatch (sim.js), avec un bonus fixe */
function mySide(g: GameState, bx: typeof bestXI, sty: StyleKey, bonus: number): SideInput {
  const ps = bx(g.sq, g.coach.f!, true).filter(x => x.p), ids = new Set(ps.map(x => x.p!.id));
  return {
    name: g.club.name, me: true, f: g.coach.f, sty, bonus,
    xi: ps.map(x => ({ p: x.p!, pos: x.pos, sl: x.sl, e: x.e })),
    bench: g.sq.filter(p => !ids.has(p.id) && !p.inj && !p.sus && !p.lo).sort((a, b) => b.r - a.r).slice(0, 9),
  };
}

/** Un match dans des conditions variées selon la graine */
function scenario(s: number) {
  const g = save();
  const opps = g.L[g.div].filter(x => x !== 'ME');
  const opp = s % 10 === 0 ? 'Glenmoor FC' : opps[s % opps.length]; // 1 match sur 10 contre un club européen fictif
  const home = s % 2 === 0, neutral = s % 15 === 0;
  return { g, opp, oppS: 52 + (s % 12), home, sty: STYLES[s % 6], bonus: (s % 7) - 3, hb: neutral ? 0 : home ? 1.2 + (s % 5) * .5 : 2.5 };
}

describe('Moteur de match : identique à src/legacy/engine.js', () => {
  it('300 matchs : mêmes événements, buts, tirs, possession, minutes jouées', () => {
    let goals = 0;
    for (let s = 1; s <= 300; s++) {
      const [a, b] = both(s,
        () => { const c = scenario(s); legacy.setG(c.g);
          const me = mySide(c.g, legacy.bestXI, c.sty, c.bonus), op = legacy.oppSide(c.opp, c.oppS);
          return c.home ? legacy.engine(me, op, c.hb) : legacy.engine(op, me, c.hb); },
        () => { const c = scenario(s);
          const me = mySide(c.g, bestXI, c.sty, c.bonus), op = oppSide(c.opp, c.oppS, c.g.clubs, c.g.club.name);
          return c.home ? engine(me, op, c.hb) : engine(op, me, c.hb); });
      expect(b).toEqual(a);
      goals += b.A.g + b.B.g;
    }
    expect(goals).toBeGreaterThan(300); // les matchs ne sont pas vides
  }, 60_000);
  it('oppSide : même onze et même banc pour chaque club de la sauvegarde', () => {
    for (let s = 1; s <= 40; s++) {
      const [a, b] = both(s,
        () => { const c = scenario(s); legacy.setG(c.g); return legacy.oppSide(c.opp, c.oppS); },
        () => { const c = scenario(s); return oppSide(c.opp, c.oppS, c.g.clubs, c.g.club.name); });
      expect(b).toEqual(a);
    }
  });
});

describe('Moteur de match : repères de réalisme (CLAUDE.md)', () => {
  // 2 000 matchs entre équipes de même niveau, avantage du terrain habituel en championnat
  const N = 2000;
  setRandom(srng(2026));
  let goals = 0, shots = 0, homeWins = 0, draws = 0;
  for (let i = 0; i < N; i++) {
    const lvl = 55 + (i % 3) * 9; // L3, L2, L1
    const side = (name: string): SideInput => {
      const sq = genSquad(lvl), L = bestXI(sq, '4-4-2').filter(x => x.p);
      return { name, me: false, f: '4-4-2', sty: STYLES[i % 6], bonus: 0, xi: L.map(x => ({ p: x.p!, pos: x.pos, sl: x.sl, e: x.e })), bench: sq.filter(p => !L.some(x => x.p === p)).slice(0, 9) };
    };
    const r = engine(side('Domicile'), side('Extérieur'), 2.5);
    goals += r.A.g + r.B.g; shots += r.A.sh + r.B.sh;
    if (r.A.g > r.B.g) homeWins++; else if (r.A.g === r.B.g) draws++;
  }
  setRandom(Math.random);
  const gpm = goals / N, spt = shots / N / 2, hw = homeWins / N;
  it(`buts par match ≈ 2,5 (mesuré : ${gpm.toFixed(2)})`, () => {
    expect(gpm).toBeGreaterThan(2.1);
    expect(gpm).toBeLessThan(3);
  });
  it(`tirs par équipe ≈ 10 (mesuré : ${spt.toFixed(1)})`, () => {
    expect(spt).toBeGreaterThan(8);
    expect(spt).toBeLessThan(13);
  });
  it(`victoires à domicile ≈ 43 % (mesuré : ${(hw * 100).toFixed(1)} %, nuls ${(draws / N * 100).toFixed(1)} %)`, () => {
    expect(hw).toBeGreaterThan(.38);
    expect(hw).toBeLessThan(.50);
  });
});
