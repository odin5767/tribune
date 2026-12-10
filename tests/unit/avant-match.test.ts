import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { actionsCles, avantMatch, cotes, meteo, resumeHTML } from '../../src/season/avantMatch.ts';

// Avant-match et résumé du match en images : purs (aucun tirage, la partie n'est pas touchée).
const fresh = (): GameState => { setRandom(srng(5)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); setRandom(Math.random); return g; };

describe('Avant-match', () => {
  it('pur ; onze, absents, météo, cotes', () => {
    const g = fresh(); g.ci = g.cal!.findIndex(e => e.t === 'L'); g.sq[0].inj = 3;
    const before = JSON.stringify(g);
    setRandom(() => { throw new Error('tirage'); });
    const h = avantMatch(g);
    setRandom(Math.random);
    expect(JSON.stringify(g)).toBe(before);
    expect(h).toContain('Onze probable'); expect(h).toContain('blessé, 3 sem.'); expect(h).toMatch(/-?\d+ °C/); expect(h).toMatch(/V \d,\d\d · N \d,\d\d · D \d,\d\d/);
  });
  it('rien hors championnat ; météo stable ; cotes cohérentes', () => {
    const g = fresh(); g.ci = g.cal!.findIndex(e => e.t !== 'L');
    expect(avantMatch(g)).toBe('');
    expect(meteo(1e12, 'Brest')).toEqual(meteo(1e12, 'Brest'));
    const [v, , d] = cotes(70, 55, true), [v2, , d2] = cotes(55, 70, false);
    expect(v).toBeLessThan(d); expect(v2).toBeGreaterThan(d2);
    const p = cotes(60, 60, true).reduce((a, c) => a + 1 / c, 0);
    expect(p).toBeGreaterThan(1); expect(p).toBeLessThan(1.12);   // marge du bookmaker
  });
});

describe('Résumé du match en images', () => {
  it('actions clés : tous les buts et rouges, puis des occasions, 6 au plus, dans l’ordre', () => {
    const ev = [{ m: 80, t: 'goal', me: 1, txt: 'But' }, { m: 5, t: 'chance', me: 0, txt: 'a' }, { m: 50, t: 'red', me: 0, txt: 'r' },
      ...Array.from({ length: 8 }, (_, i) => ({ m: 10 + i, t: 'chance', me: 1, txt: 'c' + i })), { m: 30, t: 'yel', me: 1, txt: 'j' }];
    const k = actionsCles(ev);
    expect(k.length).toBe(6); expect(k.map(e => e.m)).toEqual([...k.map(e => e.m)].sort((a, b) => a - b));
    expect(k.some(e => e.t === 'goal')).toBe(true); expect(k.some(e => e.t === 'red')).toBe(true); expect(k.some(e => e.t === 'yel')).toBe(false);
  });
  it('une carte par action ; rien sans actions gardées', () => {
    const h = resumeHTML({ home: true, label: 'J1', ev: [{ m: 12, t: 'goal', me: 1, txt: 'But de <X>' }, { m: 40, t: 'chance', me: 0, txt: 'Frappe' }] }, '#123456', '#abcdef');
    expect(h.match(/<figure/g)!.length).toBe(2); expect(h).toContain('But de &lt;X&gt;');
    expect(resumeHTML({ home: true }, '#000', '#fff')).toBe('');
  });
});
