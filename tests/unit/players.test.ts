import { describe, expect, it } from 'vitest';
import { attrs, atv, fit, genOff, genPlayer, genSquad, mkP, rl, val, wageOf } from '../../src/world/players.ts';
import { gold } from './gold.ts';
import { FN, ROLES } from '../../src/data/football.ts';
import type { Player, Role } from '../../src/types.ts';
import { seeded, save } from './helpers.ts';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const allPlayers = (g = save()): Player[] => [...g.sq, ...Object.values(g.clubs).flatMap(c => c.sq), ...g.free];

// Chaque résultat doit avoir l'empreinte qu'avait l'ancien code (core.js) avec la même graine (gold.ts).
describe('Création de joueurs : mêmes tirages que l’original', { timeout: 60_000 }, () => {
  it('genSquad sur 200 graines (niveaux L3, L2, L1, centre de formation)', () => {
    for (const s of SEEDS) {
      const lvl = [52, 61, 72][s % 3], young = s % 5 === 0;
      gold(seeded(s, () => genSquad(lvl, young)));
    }
  });
  it('genPlayer et mkP', () => {
    for (const s of SEEDS) {
      const div = (s % 3) as 0 | 1 | 2, young = s % 2 === 0;
      gold(seeded(s, () => genPlayer(div, null, young)));
      gold(seeded(s, () => mkP('M', 64, 24, 70, null, 'MOC')));
    }
  });
  it('genOff', () => {
    for (const s of SEEDS) for (const [pos, ro] of [['D', 'DC'], ['A', undefined], ['G', 'GB']] as const) {
      gold(seeded(s, () => genOff(pos, ro)));
    }
  });
});

describe('Joueurs d’une vraie sauvegarde (anciens, sans poste précis)', { timeout: 60_000 }, () => {
  it('la sauvegarde ne contient bien aucun poste précis', () => {
    expect(allPlayers().some(p => p.ro)).toBe(false);
  });
  it('rl() déduit le même poste (et poste secondaire) que l’original', () => {
    const B = allPlayers();
    B.forEach(p => rl(p));
    gold(B);
    expect(B.length).toBeGreaterThan(1000);
  });
  it('fit() sur toutes les cases, attributs, valeur et salaire', () => {
    const B = allPlayers();
    const roles = Object.keys(ROLES) as Role[];
    const res = (P: Player[], f: any, at: any, a1: any, v: any, w: any) =>
      P.map(p => [roles.map(r => f(p, r)), at(p), a1(p, 'TIR'), v(p), w(p)]);
    gold(res(B, fit, attrs, atv, val, wageOf));
  });
});

describe('Règles du jeu (sens)', () => {
  const p = (): Player => ({ id: 'x', n: `${FN[0]} Test`, pos: 'D', r: 60, age: 25, pot: 60, ct: 2, nat: 'France', w: 0, ro: 'DC', r2: 'MDC', o: [0, 0, 0, 0, 0, 0] });
  it('poste naturel 1, secondaire 0,95, voisin 0,75, gardien 0,15', () => {
    expect(fit(p(), 'DC')).toBe(1);
    expect(fit(p(), 'MDC')).toBe(.95);
    expect(fit(p(), 'DG')).toBe(.75);
    expect(fit(p(), 'GB')).toBe(.15);
  });
  it('la valeur monte avec la note et baisse après 29 ans ; salaire minimum 25 k€', () => {
    expect(val({ ...p(), r: 70 })).toBeGreaterThan(val(p()));
    expect(val({ ...p(), age: 31 })).toBeLessThan(val(p()));
    expect(wageOf({ ...p(), r: 35 })).toBe(25e3);
    expect(val({ ...p(), loan: true })).toBe(0);
  });
});
