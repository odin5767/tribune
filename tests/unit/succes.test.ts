import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { act } from '../../src/events/dossiers.ts';
import { SUCCES, succesVue, verifierSucces } from '../../src/events/succes.ts';

// Succès du président : rien sans le réglage, débloqués une seule fois, panneau pur.
const partie = (opt: boolean): GameState => { setRandom(srng(5)); const g = newGame({ ...DEFAULT_SETUP }, null); setRandom(Math.random); return opt ? completer(g) : g; };

describe('Succès du président', () => {
  it('rien sans le réglage (empreintes du banc inchangées)', () => {
    const g = partie(false); g.cap = 50000; g.cash = 9e7;
    const before = JSON.stringify(g);
    expect(verifierSucces(g)).toEqual([]); expect(succesVue(g)).toBe('');
    expect(JSON.stringify(g)).toBe(before);
  });
  it('débloqués par act, une seule fois, annoncés dans le journal', () => {
    const g = partie(true);
    expect(g.succ || {}).toEqual({});
    g.cap = 21000; g.supp = 95;
    act(g);
    expect(Object.keys(g.succ!).sort()).toEqual(['stade20', 'supp']);
    expect(g.log[0]).toContain('Succès débloqué');
    const n = g.log.length; act(g); expect(g.log.length).toBe(n);
    g.troph = [{ t: 'Vainqueur de la Coupe de France', ic: 'cup', y: '2026-2027' }];
    expect(verifierSucces(g).map(s => s.id)).toEqual(['coupe']);
  });
  it('panneau : compte, débloqués et à découvrir, pur', () => {
    const g = partie(true); g.succ = { l2: '2026-2027' };
    const before = JSON.stringify(g), h = succesVue(g);
    expect(JSON.stringify(g)).toBe(before);
    expect(h).toContain(`1 / ${SUCCES.length}`); expect(h.match(/sc-c ok/g)!.length).toBe(1);
    expect(new Set(SUCCES.map(s => s.id)).size).toBe(SUCCES.length);
  });
});
