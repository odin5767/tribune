import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { liveQ, playLeague } from '../../src/season/matchday.ts';
import { table } from '../../src/season/standings.ts';
import { multiplexVue } from '../../src/season/multiplex.ts';

// Multiplex de la dernière journée : rien n'est tiré dans la partie (même partie avec ou sans), au coup de sifflet final les
// scores et le classement sont ceux de la journée jouée.
const fresh = (seed = 5): GameState => { setRandom(srng(seed)); const g = newGame({ ...DEFAULT_SETUP }, null); g.tuto = 2; g.modal = null; g.pending = []; return g; };
const copy = <T,>(g: T): T => JSON.parse(JSON.stringify(g));
const last = (g: GameState) => g.fix![g.div].length - 1;

describe('Multiplex de la dernière journée', () => {
  it('seulement pour la dernière journée montrée en direct ; la partie est la même avec ou sans', () => {
    const g = fresh(), a = copy(g), b = copy(g); b.opt!.live = false;
    liveQ.length = 0; setRandom(srng(1)); playLeague(a, { r: last(a) });
    const L = liveQ[0]; liveQ.length = 0;
    setRandom(srng(1)); playLeague(b, { r: last(b) });
    expect(L.mx).toBeDefined();
    expect(JSON.stringify(b)).toBe(JSON.stringify({ ...a, opt: { ...a.opt, live: false } }));
    const c = copy(g); setRandom(srng(1)); playLeague(c, { r: 0 }); expect(liveQ[0].mx).toBeUndefined();
    liveQ.length = 0; setRandom(Math.random);
  });
  it('au coup de sifflet : scores et classement de la journée ; au coup d’envoi : classement d’avant', () => {
    const g = fresh(), before = table(g, g.div).map(t => t.id);
    liveQ.length = 0; setRandom(srng(2)); playLeague(g, { r: last(g) }); setRandom(Math.random);
    const L = liveQ[0]; liveQ.length = 0;
    const v0 = multiplexVue(L.mx!, 0), v90 = multiplexVue(L.mx!, 90);
    expect(v0.matches.every(x => x.x === 0 && x.y === 0)).toBe(true);
    expect(v0.rows.map(r => r.n)).toEqual(before.map(id => L.mx!.rows.find(r => r.id === id)!.n));
    const after = table(g, g.div);
    expect(v90.rows.map(r => [r.n, r.pts])).toEqual(after.map(t => [L.mx!.rows.find(r => r.id === t.id)!.n, t.pts]));
    expect(v90.matches[0].me).toBe(true);
    const us = L.home ? [v90.matches[0].x, v90.matches[0].y] : [v90.matches[0].y, v90.matches[0].x];
    expect(us).toEqual([L.us, L.th]);
    expect(v90.rows.filter(r => r.cls === 'up')).toHaveLength(2);
    expect(v90.rows.filter(r => r.cls === 'dn')).toHaveLength(3);
  });
});
