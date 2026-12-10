import { describe, expect, it } from 'vitest';
import * as D from '../../src/data/football.ts';
import { DATA_FILES, dataPrelude, readData } from '../../scripts/data.mjs';
import { plain } from './helpers.ts';
import { gold } from './gold.ts';

// Chaque table doit avoir l'empreinte qu'avait celle de l'ancien code (gold.ts)
describe('Référentiel TypeScript : identique à celui de l’ancien code', () => {
  const names = ['DIV', 'LVL', 'FN', 'LN', 'NATP', 'ROLES', 'RO_OFF', 'RO_MIX', 'NEAR', 'FS', 'FORM', 'STYL', 'STC', 'AK', 'AW', 'AP', 'COACH_STY', 'STY'] as const;
  for (const n of names) it(n, () => gold(plain((D as any)[n])));
});

describe('Cohérence de data/*.json (protège les modifications à la main)', () => {
  const all = Object.assign({}, ...DATA_FILES.map(f => readData(f))) as Record<string, any>;
  const roles = Object.keys(all.ROLES), lines = ['G', 'D', 'M', 'A'];
  const forms = Object.keys(all.FS), styles = Object.keys(all.STYL);
  const attrs = Object.keys(all.ATN);

  it('chaque fichier se transforme en constantes sans doublon', () => {
    expect(() => dataPrelude()).not.toThrow();
  });
  it('3 divisions, de la plus faible à la plus forte', () => {
    expect(all.DIV).toHaveLength(3);
    expect(all.LVL).toHaveLength(3);
    for (let i = 1; i < 3; i++) {
      expect(all.LVL[i]).toBeGreaterThan(all.LVL[i - 1]);
      expect(all.DIV[i].tv).toBeGreaterThan(all.DIV[i - 1].tv);
      expect(all.DIV[i].bud[0]).toBeGreaterThan(all.DIV[i - 1].bud[0]);
    }
    for (const d of all.DIV) for (const k of ['opp', 'coach', 'bud']) expect(d[k][0]).toBeLessThan(d[k][1]);
  });
  it('postes : une ligne valide, un profil de 6 attributs, des voisins existants', () => {
    for (const r of roles) {
      expect(lines).toContain(all.ROLES[r][0]);
      expect(all.RO_OFF[r]).toHaveLength(6);
    }
    for (const [r, nb] of Object.entries(all.NEAR) as [string, Record<string, number>][]) {
      expect(roles).toContain(r);
      for (const [r2, f] of Object.entries(nb)) { expect(roles).toContain(r2); expect(f).toBeGreaterThan(0); expect(f).toBeLessThan(1); }
    }
  });
  it('tirage des postes : chaque ligne a des proportions qui font 100 %', () => {
    for (const l of lines) {
      const mix = all.RO_MIX[l] as [string, number][];
      mix.forEach(([r]) => expect(all.ROLES[r][0]).toBe(l));
      expect(mix.reduce((a, [, w]) => a + w, 0)).toBeCloseTo(1, 6);
    }
  });
  it('systèmes : 11 cases, un seul gardien, des postes existants', () => {
    for (const f of forms) {
      const cases = all.FS[f].flat() as string[];
      expect(cases, f).toHaveLength(11);
      expect(cases.filter(c => c === 'GB'), f).toHaveLength(1);
      cases.forEach(c => expect(roles).toContain(c));
    }
  });
  it('styles : attributs, systèmes et calibrage existants', () => {
    for (const s of styles) {
      for (const [, a] of all.STYL[s].k) expect(attrs).toContain(a);
      for (const f of Object.keys(all.STYL[s].syn)) expect(forms).toContain(f);
      expect(typeof all.STC[s]).toBe('number');
    }
    for (const list of Object.values(all.COACH_STY) as string[][]) list.forEach(s => expect(styles).toContain(s));
    for (const [st] of all.STY) expect(all.COACH_STY[st], st).toBeDefined();
  });
  it('attributs : 6 clés connues et des poids qui font 100 %', () => {
    for (const k of ['G', 'O']) { expect(all.AK[k]).toHaveLength(6); all.AK[k].forEach((a: string) => expect(attrs).toContain(a)); }
    for (const l of lines) { expect(all.AW[l].reduce((a: number, b: number) => a + b, 0)).toBeCloseTo(1, 6); expect(all.AP[l]).toHaveLength(6); }
  });
  it('sponsors : les parts des emplacements font 80 % (le reste vient des partenaires locaux)', () => {
    const tot = Object.values(all.SLOTS as Record<string, { s: number }>).reduce((a, x) => a + x.s, 0);
    expect(tot).toBeCloseTo(.8, 6);
  });
  it('coupes : autant de primes et de dates que de tours', () => {
    expect(all.CUPP).toHaveLength(all.CUPR.length);
    expect(all.CUPAT).toHaveLength(all.CUPR.length);
  });
  it('noms : assez de choix et pas de doublon de ville ni de club européen', () => {
    for (const k of ['FN', 'LN', 'TOWNS', 'EUC']) expect(all[k].length, k).toBeGreaterThanOrEqual(20);
    for (const k of ['TOWNS', 'EUC', 'FN', 'LN']) expect(new Set(all[k]).size, k).toBe(all[k].length);
  });
  it('personnages : rôle et description en texte simple (affichés sans HTML par Personnages.svelte)', () => {
    for (const [k, d] of Object.entries(all.NPCD) as [string, any][]) for (const x of [d.r, d.d]) expect(x, k).not.toMatch(/[<>&]/);
  });
});
