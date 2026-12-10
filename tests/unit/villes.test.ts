import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import { DEFAULT_SETUP, newGame, type Setup } from '../../src/season/newgame.ts';
import { attendance } from '../../src/economy/finances.ts';
import { choisirVille, nommerVille } from '../../src/actions.ts';
import { CARTE, projeter, publicVille, villeNommee, VILLES, voisine } from '../../src/world/villes.ts';

// Villes de France (data/villes.json) : public potentiel, région, rival voisin ; une ville inventée ne change rien.
const partie = (s: Partial<Setup>, seed = 5) => { setRandom(srng(seed)); const g = newGame({ ...DEFAULT_SETUP, cr: { ...DEFAULT_SETUP.cr }, ...s }, null); setRandom(Math.random); return g; };

describe('Villes', () => {
  it('données : champs complets, noms uniques, positions sur la carte', () => {
    expect(VILLES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(VILLES.map(v => v.n)).size).toBe(VILLES.length);
    VILLES.forEach(v => {
      expect(v.r && v.pop > 0 && v.fv >= .9 && v.fv <= 1.3).toBeTruthy();
      const [x, y] = projeter(v.la, v.lo);
      expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(100);
      expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(100);
    });
    expect(CARTE).toHaveLength(2);
  });
  it('public : petite ville ≥ 0,75, grande ≤ 1,3 (fois la ferveur) ; voisine : la plus proche', () => {
    VILLES.forEach(v => { const p = publicVille(v); expect(p).toBeGreaterThanOrEqual(.75 * v.fv - .01); expect(p).toBeLessThanOrEqual(1.3 * v.fv + .01); });
    expect(voisine(villeNommee('Brest')).n).toBe('Quimper');
    expect(voisine(villeNommee('Bastia')).n).toBe('Ajaccio');
    expect(voisine(villeNommee('Metz')).n).toBe('Nancy');
  });
  it('écran de création : choisir une ville (le nom « FC … » suit), taper un nom reconnu ou inventé', () => {
    const s: Setup = { ...DEFAULT_SETUP, cr: { ...DEFAULT_SETUP.cr } };
    choisirVille(s, villeNommee('Brest'));
    expect([s.name, s.city, s.v]).toEqual(['FC Brest', 'Brest', villeNommee('Brest')]);
    s.name = 'Stade Ouest'; choisirVille(s, villeNommee('Nîmes')); expect(s.name).toBe('Stade Ouest');
    nommerVille(s, 'nîmes '); expect(s.v).toBe(villeNommee('Nîmes'));
    nommerVille(s, 'Valcourt'); expect(s.v).toBeUndefined();
  });
  it('nouvelle partie : ville inventée identique à l’original ; vraie ville : public, région, rival voisin', () => {
    const a = partie({}), b = partie({ v: null, city: 'Valcourt' });
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    expect(a.club.pub).toBeUndefined();
    const i = villeNommee('Brest'), g = partie({ v: i, city: 'Brest', name: 'FC Brest' });
    expect(g.club).toMatchObject({ city: 'Brest', reg: 'Bretagne', pub: publicVille(VILLES[i]) });
    expect(g.clubs[g.rival!].n.endsWith(' Quimper')).toBe(true);
    // même partie à part le public et le nom du rival : même calendrier, mêmes effectifs
    expect(JSON.stringify(g.sq)).toBe(JSON.stringify(partie({ name: 'FC Brest', city: 'Brest' }).sq));
  });
  it('le public de la ville multiplie l’affluence', () => {
    const g = partie({}); g.cap = 1e6; g.abo = null as never;
    const opp = g.L[g.div].find(x => x !== 'ME' && x !== g.rival)!;
    const att = (pub?: number) => { g.club.pub = pub; setRandom(srng(1)); const x = attendance(g, opp, 'L'); setRandom(Math.random); return x; };
    expect(att(1.2) / att(undefined)).toBeCloseTo(1.2, 1);
    expect(att(.8)).toBeLessThan(att(undefined));
  });
});
