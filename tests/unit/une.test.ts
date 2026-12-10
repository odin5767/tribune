import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { aVille, deVille, journal, une, uneHTML } from '../../src/season/une.ts';

// La une du journal local : pure (aucun tirage, la partie n'est pas touchée), titre selon le contexte.
const fresh = (): GameState => { setRandom(srng(5)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); setRandom(Math.random); return g; };
const jouer = (g: GameState, us: number, th: number, label = 'Ligue 3 · J5', extra: Record<string, unknown> = {}) => {
  const oid = Object.keys(g.clubs).find(id => id !== g.rival)!;
  g.last = { home: true, oid, opp: 'US Exemple', us, th, k: us > th ? 'V' : us < th ? 'D' : 'N', att: 4321, label, sc: '', motm: '', ...extra } as any;
  return g;
};

describe('Une du journal local', () => {
  it('pure, stable, rien sans match', () => {
    const g = fresh(); g.last = null;
    expect(une(g)).toBeNull(); expect(uneHTML(g, '#123')).toBe('');
    jouer(g, 2, 0); g.form5 = ['V'];
    const before = JSON.stringify(g);
    setRandom(() => { throw new Error('tirage'); });
    const a = uneHTML(g, '#123'), b = uneHTML(g, '#123');
    setRandom(Math.random);
    expect(JSON.stringify(g)).toBe(before); expect(a).toBe(b);
    expect(a).toContain('class="une V"'); expect(a).toMatch(/4\s321 spectateurs/);
  });
  it('titres selon le contexte', () => {
    const g = fresh();
    g.form5 = ['D', 'V']; jouer(g, 5, 0); expect(une(g)!.titre).toMatch(/écrase|Démonstration|leçon|balayé/);
    g.form5 = ['V', 'D']; jouer(g, 0, 4); expect(une(g)!.titre).toMatch(/claque|humilié|noire|Naufrage/);
    g.form5 = ['D', 'D', 'D']; jouer(g, 0, 1); expect(une(g)!.sur).toBe('Inquiétude');
    g.form5 = ['V', 'V', 'V']; jouer(g, 1, 0); expect(une(g)!.sur).toBe('Série');
    g.form5 = ['V']; g.last = null; jouer(g, 1, 0, 'Coupe de France · 8e de finale'); expect(une(g)!.sur).toBe('Coupe');
    jouer(g, 1, 1, 'Coupe de France · 8e de finale', { tab: 'Éliminé aux tirs au but' }); expect(une(g)!.titre).toMatch(/Coupe|aventure/);
    if (g.rival) { jouer(g, 2, 1); (g.last as any).oid = g.rival; expect(une(g)!.sur).toBe('Derby'); }
  });
  it('noms de ville et de journal', () => {
    expect(deVille('Brest')).toBe('de Brest'); expect(deVille('Le Havre')).toBe('du Havre'); expect(deVille('Amiens')).toBe('d’Amiens');
    expect(aVille('Le Mans')).toBe('au Mans'); expect(aVille('Lens')).toBe('à Lens');
    expect(journal('Brest')).toBe(journal('Brest')); expect(journal('Le Havre')).toMatch(/du Havre$/);
  });
});
