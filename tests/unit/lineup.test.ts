import { describe, expect, it } from 'vitest';
import { avgE, bestXI, chooseForm, chooseSty, clubStr, styleFit } from '../../src/world/lineup.ts';
import { gold } from './gold.ts';
import { genSquad } from '../../src/world/players.ts';
import { FORMATIONS, STYLES } from '../../src/data/football.ts';
import type { Club } from '../../src/types.ts';
import { plain, save, seeded } from './helpers.ts';

// Chaque résultat doit avoir l'empreinte qu'avait l'ancien code (core.js) dans la même situation (gold.ts).
describe('Composition : identique à l’original', { timeout: 60_000 }, () => {
  it('bestXI, styleFit et avgE pour chaque club de la sauvegarde, dans les 8 systèmes', () => {
    const B = save();
    const run = (g: any, bx: any, sf: any, ae: any) => Object.values(g.clubs as Record<string, Club>).map(c =>
      FORMATIONS.map(f => { const L = bx(c.sq, f, false); return [L, ae(L), STYLES.map(s => sf(L, s, f))]; }));
    gold(plain(run(B, bestXI, styleFit, avgE)));
  });
  it('bestXI de notre club (forme, moral, joueur imposé)', () => {
    const B = save();
    const forced = B.sq[B.sq.length - 1].id;
    const b = plain(FORMATIONS.map(f => bestXI(B.sq, f, true, forced)));
    gold(b);
    expect(b[0].some((x: any) => x.p?.id === forced)).toBe(true);
  });
  it('bestXI avec beaucoup d’égalités, peu de joueurs, ou des notes invalides (NaN)', () => {
    // L'ordre des égalités décide du onze : notes et postes très répétés, effectifs courts, joueurs sans note
    for (let s = 1; s <= 120; s++) {
      const B = save();
      const shape = (sq: any[]) => {
        sq.forEach((p, k) => { p.r = 60 + (k * s) % 3; p.fit = 80 + (k % 2) * 10; p.mor = 60; if (s % 4 === 0) { p.ro = ['DC', 'MC', 'BU', 'GB'][k % 4]; p.pos = ['D', 'M', 'A', 'G'][k % 4]; p.r2 = undefined; } });
        if (s % 5 === 0) sq.splice(8 + s % 4);          // moins de 11 joueurs disponibles
        if (s % 7 === 0) sq.forEach((p, k) => { if (k % 3 === 0) p.r = undefined; });   // scores NaN
        return sq;
      };
      const sb = shape(B.sq), me = s % 2 === 0, forced = s % 3 ? null : sb[s % sb.length].id;
      gold(plain(FORMATIONS.map(f => bestXI(sb, f, me, me ? forced : null))), `cas ${s}`);
      gold(plain([chooseForm(sb, 80, STYLES[s % 6])]), `cas ${s}`);
    }
  });
  it('chooseForm, chooseSty et clubStr sur 60 effectifs générés', () => {
    for (let s = 1; s <= 60; s++) {
      const tac = 40 + (s * 13) % 45, pref = STYLES[s % STYLES.length];
      gold(seeded(s, () => { const sq = genSquad(55 + s % 20); const f = chooseForm(sq, tac, pref) || '4-4-2';
          const c: Club = { id: 'c', n: 'Club', div: 0, bud: 1, tac, sq, f, s: 0 }; return [f, chooseSty(sq, f, tac, pref), clubStr(c), c.sty]; }));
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
