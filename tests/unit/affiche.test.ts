import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { affiche } from '../../src/season/affiche.ts';
import { nextOpp } from '../../src/season/matchday.ts';
import { win } from '../../src/world/ourclub.ts';

// Affiche du prochain match (Bureau) : pure, places au classement, enjeu, prochains rendez-vous.
const fresh = (): GameState => { setRandom(srng(5)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); setRandom(Math.random); return g; };
const toLeague = (g: GameState, r = 2) => { g.ci = g.cal!.findIndex(e => e.t === 'L' && e.r === r); g.week = r; return g; };

describe('Affiche du prochain match', () => {
  it('pure : ne touche pas la partie, aucun tirage', () => {
    const g = toLeague(fresh()), before = JSON.stringify(g);
    setRandom(() => { throw new Error('tirage'); });
    affiche(g);
    setRandom(Math.random);
    expect(JSON.stringify(g)).toBe(before);
  });
  it('rangs et points des deux clubs ; enjeu du derby ; fin du mercato annoncée', () => {
    const g = toLeague(fresh()), a = affiche(g)!;
    expect(a.me!.rk).toBeGreaterThan(0); expect(a.op!.rk).toBeGreaterThan(0);
    expect(win(g)).toBe(true);
    expect(a.suite[0]).toMatch(/^Fin du mercato (demain|dans \d+ jours)$/);
    g.rival = nextOpp(g)!.id;
    expect(affiche(g)!.enjeu).toMatch(/^Derby/);
  });
  it('un derby à venir est annoncé ; les dernières journées sont comptées', () => {
    const g = toLeague(fresh(), 10);
    const r = g.cal!.filter(e => e.t === 'L' && (e.r as number) > 10 && (e.r as number) <= 13).map(e => e.r as number);
    g.ci = g.cal!.findIndex(e => e.t === 'L' && e.r === 13); g.rival = nextOpp(g)!.id; g.ci = g.cal!.findIndex(e => e.t === 'L' && e.r === 11); g.week = 11;
    expect(r.length).toBeGreaterThan(0);
    expect(affiche(g)!.suite.some(s => s.startsWith('Derby contre'))).toBe(true);
    const f = toLeague(fresh(), 31); f.week = 31;
    expect(affiche(f)!.suite.some(s => /Plus que 3 journées/.test(s))).toBe(true);
  });
});
