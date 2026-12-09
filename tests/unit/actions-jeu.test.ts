import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { advance } from '../../src/season/advance.ts';
import { continuer, engagerEntraineur, offreAuClub, offreAuJoueur, ouvrirNegociation, proposerEntraineurs } from '../../src/actions.ts';
import { hire } from '../../src/world/coach.ts';
import { negClub, negPlayer, startNeg } from '../../src/world/negotiation.ts';

// Les actions nommées des derniers gestes de l'interface (« Continuer », « Engager », ouvrir une négociation, offres) :
// mêmes effets que les fonctions du jeu qu'elles appellent, et les cas où elles ne font rien.
const fresh = (seed = 5): GameState => { setRandom(srng(seed)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); g.tuto = 2; g.modal = null; return g; };
const copy = <T,>(g: T): T => JSON.parse(JSON.stringify(g));
const same = (f: (g: GameState) => unknown, h: (g: GameState) => unknown, g0: GameState, seed = 9) => {
  const a = copy(g0), b = copy(g0);
  setRandom(srng(seed)); const ra = f(a); setRandom(srng(seed)); const rb = h(b);
  expect(JSON.stringify([b, rb ?? null])).toBe(JSON.stringify([a, ra ?? null]));
};

describe('Actions nommées : Continuer, Engager, négociation', () => {
  it('« Continuer » joue la prochaine date, comme advance', () => {
    const g = fresh();
    same(x => advance(x, null), x => { expect(continuer(x, null)).toBe(true); }, g);
  });
  it('« Continuer » ne fait rien : dossier en attente, fenêtre ouverte, mandat fini, plus de date', () => {
    const g = fresh();
    const cases: [string, (x: GameState) => void][] = [
      ['dossier', x => { x.pending = [{ id: 'x', c: {} } as any]; }],
      ['fenêtre', x => { x.modal = { k: 'obj' } as any; }],
      ['mandat fini', x => { x.over = 'Révoqué'; }],
      ['plus de date', x => { x.ci = x.cal!.length; }]];
    for (const [k, prep] of cases) {
      const x = copy(g); prep(x); const before = JSON.stringify(x);
      expect(continuer(x, null), k).toBe(false);
      expect(JSON.stringify(x), k).toBe(before);
    }
  });
  it('« Engager » : le candidat choisi, comme hire', () => {
    const g = fresh(); setRandom(srng(3)); proposerEntraineurs(g);
    for (const i of [0, 1, 2]) same(x => hire(x, i), x => engagerEntraineur(x, i), g);
  });
  it('ouvrir une négociation : celle de startNeg ; l’actuelle si le joueur est introuvable', () => {
    const g = fresh(), c = g.L[g.div].find(x => x !== 'ME')!, p = g.clubs[c].sq[2];
    // (startNeg tire au hasard : même graine des deux côtés)
    same(x => startNeg(x, c, p.id), x => ouvrirNegociation(x, c, p.id, null), g);
    same(x => startNeg(x, 'ME', x.sq[0].id), x => ouvrirNegociation(x, 'ME', x.sq[0].id, { cid: 'autre' } as any), g);   // prolongation
    same(x => startNeg(x, c, p.id, 0.8), x => ouvrirNegociation(x, c, p.id, null, 0.8), g);   // remise d'un rapport de recruteur
    const n = { cid: c, id: 'en-cours' } as any;
    expect(ouvrirNegociation(copy(g), c, 'absent', n)).toBe(n);
    expect(ouvrirNegociation(copy(g), c, 'absent', null)).toBe(null);
  });
  it('offres au club et au joueur : comme negClub et negPlayer', () => {
    const g = fresh(), c = g.L[g.div].find(x => x !== 'ME')!;
    for (const p of g.clubs[c].sq.slice(0, 8)) {
      const n = startNeg(g, c, p.id); if (!n) continue;
      for (const f of [0.8, 1, 1.2]) {
        same(x => { const m = copy(n as any); negClub(x, m, f); return m; }, x => { const m = copy(n as any); offreAuClub(x, m, f); return m; }, g);
        same(x => { const m = copy({ ...n, stage: 'player' } as any); negPlayer(x, m, f); return m; }, x => { const m = copy({ ...n, stage: 'player' } as any); offreAuJoueur(x, m, f); return m; }, g);
      }
    }
  });
});
