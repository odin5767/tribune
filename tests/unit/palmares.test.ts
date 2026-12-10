import { describe, expect, it } from 'vitest';
import { random, setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { botGame, botStep } from '../../src/season/bot.ts';
import { histoireVue, palmares, titres, titresTxt } from '../../src/season/palmares.ts';
import { table } from '../../src/season/standings.ts';
import { worldFast } from '../../src/season/playoffs.ts';

// Palmarès du football français (g.wh, réglage g.opt.hist) : champions des trois divisions et vainqueur de la Coupe de France
// à chaque saison, titres des clubs, chiffres de notre club. Sans le réglage, rien n'est inscrit (empreintes, banc).
const copy = <T,>(g: T): T => JSON.parse(JSON.stringify(g));
/** Une partie jouée par le bot pendant n saisons, avec ou sans le réglage */
const joue = (n: number, hist: boolean, seed = 11): GameState => {
  setRandom(srng(seed)); const s = botGame(); botStep(s); if (hist) { completer(s.g!); s.g!.opt!.ag = false; }   // l'assemblée générale (autre test) changerait la partie
  for (let i = 0; i < 20000 && s.g!.season <= n && !s.g!.over; i++) botStep(s);
  return s.g!;
};

describe('Palmarès', () => {
  it('le réglage est posé par completer, pas par newGame', () => {
    setRandom(srng(5)); const g = newGame({ ...DEFAULT_SETUP }, null);
    expect(g.opt!.hist).toBeUndefined();
    expect(completer(g).opt!.hist).toBe(true);
  });
  it('une saison par an : trois champions et un vainqueur de coupe ; sans le réglage, rien', { timeout: 120000 }, () => {
    const g = joue(4, true), sans = joue(2, false);
    expect(sans.wh).toBeUndefined();
    expect(g.wh!.length).toBe(g.hist.length);
    expect(g.wh!.map(s => s.y)).toEqual(g.hist.map(h => h.y));
    for (const s of g.wh!) { expect(s.ch).toHaveLength(3); s.ch.forEach(c => expect(c.n).toBeTruthy()); expect(s.cdf!.n).toBeTruthy(); }
    // chaque champion de L1 était bien en L1 (le palmarès retient le premier du classement final)
    const v = histoireVue(g);
    expect(v.saisons[0].y).toBe(g.wh!.at(-1)!.y);
    expect(v.top.reduce((a, c) => a + c.t[0], 0)).toBe(g.wh!.length);
    expect(v.nb).toBe(g.hist.length);
    expect(v.par.reduce((a, b) => a + b, 0) + v.n2).toBe(g.hist.length);
  });
  it('champions : les premiers des classements ; aucun tirage au hasard du jeu ; pas deux fois la même saison', () => {
    setRandom(srng(3)); const g = completer(newGame({ ...DEFAULT_SETUP }, null));
    g.n2 = 1; g.L[0] = g.L[0].filter(x => x !== 'ME').concat(g.L[1].filter(x => x !== 'ME').slice(0, 1));
    const w = copy(g); setRandom(srng(9));
    // une saison du monde jouée d'un coup (comme pendant notre National 2) inscrit sa ligne
    worldFast(w);
    expect(w.wh).toHaveLength(1);
    const x = copy(g); setRandom(srng(4)); x.tab = copy(w.tab); const r0 = random(); setRandom(srng(4));
    x.year = 2040; palmares(x); expect(random()).toBe(r0);
    expect(x.wh!.at(-1)!.ch.map(c => c.id)).toEqual([0, 1, 2].map(d => table(x, d)[0].id));
    palmares(x); expect(x.wh!.filter(s => s.y === 2040)).toHaveLength(1);
  });
  it('titres d’un club et phrase du palmarès', () => {
    const g = { wh: [
      { y: 2030, ch: [{ id: 'a', n: 'A' }, { id: 'b', n: 'B' }, { id: 'c', n: 'C' }], cdf: { id: 'c', n: 'C' } },
      { y: 2031, ch: [{ id: 'x', n: 'X' }, { id: 'a', n: 'A' }, { id: 'c', n: 'C' }], cdf: { id: 'ME', n: 'Nous' } }],
      clubs: {}, club: { name: 'Nous' }, hist: [], fin: [] } as unknown as GameState;
    expect(titres(g, 'c')).toEqual({ ch: [[], [], [2030, 2031]], cdf: [2030] });
    expect(titresTxt(g, 'c')).toBe('2 × champion de Ligue 1 (2030, 2031) · 1 Coupe de France (2030)');
    expect(titresTxt(g, 'zz')).toBe('');
    const v = histoireVue(g);
    expect(v.top[0].n).toBe('C'); expect(v.top[0].t).toEqual([2, 1, 0, 0]);
    expect(v.saisons[0].cdf).toEqual({ n: 'Nous', me: true });
  });
});
