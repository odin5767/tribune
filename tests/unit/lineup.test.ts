import { describe, expect, it } from 'vitest';
import { avgE, bestXI, chooseForm, chooseSty, clubStr, styleFit } from '../../src/world/lineup.ts';
import { genSquad } from '../../src/world/players.ts';
import { FORMATIONS, STYLES } from '../../src/data/football.ts';
import type { Club } from '../../src/types.ts';
import { both, legacy, plain, save } from './helpers.ts';

describe('Composition : identique à l’original', () => {
  it('bestXI, styleFit et avgE pour chaque club de la sauvegarde, dans les 8 systèmes', () => {
    const A = save(), B = save();
    const run = (g: any, bx: any, sf: any, ae: any) => Object.values(g.clubs as Record<string, Club>).map(c =>
      FORMATIONS.map(f => { const L = bx(c.sq, f, false); return [L, ae(L), STYLES.map(s => sf(L, s, f))]; }));
    expect(plain(run(B, bestXI, styleFit, avgE))).toEqual(plain(run(A, legacy.bestXI, legacy.styleFit, legacy.avgE)));
  });
  it('bestXI de notre club (forme, moral, joueur imposé)', () => {
    const A = save(), B = save();
    const forced = A.sq[A.sq.length - 1].id;
    legacy.setG({ forced });
    const a = plain(FORMATIONS.map(f => legacy.bestXI(A.sq, f, true)));
    const b = plain(FORMATIONS.map(f => bestXI(B.sq, f, true, forced)));
    expect(b).toEqual(a);
    expect(b[0].some((x: any) => x.p?.id === forced)).toBe(true);
  });
  it('bestXI avec beaucoup d’égalités, peu de joueurs, ou des notes invalides (NaN)', () => {
    // L'ordre des égalités décide du onze : notes et postes très répétés, effectifs courts, joueurs sans note
    for (let s = 1; s <= 120; s++) {
      const A = save(), B = save();
      const shape = (sq: any[]) => {
        sq.forEach((p, k) => { p.r = 60 + (k * s) % 3; p.fit = 80 + (k % 2) * 10; p.mor = 60; if (s % 4 === 0) { p.ro = ['DC', 'MC', 'BU', 'GB'][k % 4]; p.pos = ['D', 'M', 'A', 'G'][k % 4]; p.r2 = undefined; } });
        if (s % 5 === 0) sq.splice(8 + s % 4);          // moins de 11 joueurs disponibles
        if (s % 7 === 0) sq.forEach((p, k) => { if (k % 3 === 0) p.r = undefined; });   // scores NaN
        return sq;
      };
      const sa = shape(A.sq), sb = shape(B.sq), me = s % 2 === 0, forced = s % 3 ? null : sa[s % sa.length].id;
      legacy.setG({ forced });
      const a = plain(FORMATIONS.map(f => legacy.bestXI(sa, f, me)));
      const b = plain(FORMATIONS.map(f => bestXI(sb, f, me, me ? forced : null)));
      expect(b, `cas ${s}`).toEqual(a);
      expect(plain([chooseForm(sb, 80, STYLES[s % 6])]), `cas ${s}`).toEqual(plain([legacy.chooseForm(sa, 80, STYLES[s % 6])]));
    }
  });
  it('chooseForm, chooseSty et clubStr sur 60 effectifs générés', () => {
    for (let s = 1; s <= 60; s++) {
      const tac = 40 + (s * 13) % 45, pref = STYLES[s % STYLES.length];
      const [a, b] = both(s,
        () => { const sq = legacy.genSquad(55 + s % 20); const f = legacy.chooseForm(sq, tac, pref) || '4-4-2';
          const c: any = { id: 'c', n: 'Club', div: 0, bud: 1, tac, sq, f, s: 0 }; return [f, legacy.chooseSty(sq, f, tac, pref), legacy.clubStr(c), c.sty]; },
        () => { const sq = genSquad(55 + s % 20); const f = chooseForm(sq, tac, pref) || '4-4-2';
          const c: Club = { id: 'c', n: 'Club', div: 0, bud: 1, tac, sq, f, s: 0 }; return [f, chooseSty(sq, f, tac, pref), clubStr(c), c.sty]; });
      expect(b).toEqual(a);
    }
  });
});

describe('Composition : règles (sens)', () => {
  it('un onze complet de 11 joueurs, chacun une seule fois, sans blessé', () => {
    const g = save(), sq = g.sq;
    sq[0].inj = 3;
    const L = bestXI(sq, '4-3-3');
    const ids = L.filter(x => x.p).map(x => x.p!.id);
    expect(ids).toHaveLength(11);
    expect(new Set(ids).size).toBe(11);
    expect(ids).not.toContain(sq[0].id);
  });
  it('un entraîneur limité (tac < 58) ne change pas de système', () => {
    expect(chooseForm(save().sq, 50, 'pos')).toBeNull();
  });
});
