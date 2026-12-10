import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { choose, E } from '../../src/events/dossiers.ts';
import { deadline, dernierJour } from '../../src/events/deadline.ts';
import { botGame, botStep } from '../../src/season/bot.ts';
import { win } from '../../src/world/ourclub.ts';

// Dernier jour du mercato (étape 7, réglage g.opt.dl) : la veille de la fermeture, jusqu'à trois appels (dossiers « dl »).
const fresh = (seed = 5): GameState => { setRandom(srng(seed)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); g.tuto = 2; g.modal = null; g.pending = []; setRandom(Math.random); return g; };
const copy = <T,>(g: T): T => JSON.parse(JSON.stringify(g));
const veille = (g: GameState) => { while (!dernierJour(g)) g.ci!++; return g; };
const pick = (g: GameState, prefix: string) => {
  const ev = g.pending[0], ch = E[ev.id].ch(g, ev.c), i = ch.findIndex(c => c.l.startsWith(prefix));
  expect(i, prefix).toBeGreaterThanOrEqual(0);
  choose(g, i);
  return ev.out as string;
};

describe('Dernier jour du mercato', { timeout: 120_000 }, () => {
  it('la veille de la fermeture seulement, une fois par mercato ; sans le réglage, rien', () => {
    const g = veille(fresh());
    expect(win(g)).toBe(true);
    const n = copy(g); n.ci!++; expect(win(n)).toBe(false);
    const s = copy(g); delete s.opt!.dl; deadline(s); expect(s.pending).toHaveLength(0); expect(s.dlc).toBeUndefined();
    setRandom(srng(1)); deadline(g); setRandom(Math.random);
    const dl = g.pending.filter(e => e.id === 'dl');
    expect(dl.length).toBeGreaterThan(0);
    expect(dl.map(e => e.c.h)).toEqual(['11 h 05', '17 h 40', '23 h 52'].slice(0, dl.length));
    g.pending = []; deadline(g); expect(g.pending).toHaveLength(0);
    const avant = copy(g); avant.ci!--; avant.dlc = undefined; deadline(avant); expect(avant.pending).toHaveLength(0);
  });
  it('signer le joueur bradé : il quitte son club, rejoint l’effectif, la caisse paie prix et commission', () => {
    const g = veille(fresh()); g.cash = 50e6;
    for (let s = 0; s < 40 && !g.pending.some(e => e.c.k === 'brade'); s++) { g.pending = []; g.dlc = undefined; setRandom(srng(s)); deadline(g); }
    setRandom(Math.random);
    g.pending = g.pending.filter(e => e.c.k === 'brade');
    const c = g.pending[0].c, club = g.clubs[c.cid], cash = g.cash, n = g.sq.length;
    expect(E.dl.x(g, c)).toContain('doit vendre avant minuit');
    pick(g, 'Signer');
    expect(g.sq).toHaveLength(n + 1);
    expect(club.sq.some(p => p.id === c.id)).toBe(false);
    expect(g.cash).toBe(cash - c.px - Math.round(c.px * .08));
    expect(g.sq.find(p => p.id === c.id)!.w).toBe(c.w);
  });
  it('offre folle acceptée : le joueur part ; refusée : il reste, content', () => {
    const g = veille(fresh());
    for (let s = 0; s < 40 && !g.pending.some(e => e.c.k === 'offre'); s++) { g.pending = []; g.dlc = undefined; setRandom(srng(s)); deadline(g); }
    setRandom(Math.random);
    g.pending = g.pending.filter(e => e.c.k === 'offre');
    const c = g.pending[0].c;
    const a = copy(g); pick(a, 'Accepter'); expect(a.sq.some(p => p.id === c.id)).toBe(false); expect(a.cash).toBeGreaterThan(g.cash);
    const r = copy(g), m = r.sq.find(p => p.id === c.id)!.mor!; pick(r, 'Refuser'); expect(r.sq.find(p => p.id === c.id)!.mor).toBe(Math.min(100, m + 5));
  });
  it('joueur qui force son départ : seulement s’il est mécontent ; le retenir pèse sur le vestiaire', () => {
    const g = veille(fresh()); g.sq.forEach(p => { p.mor = 70; });
    for (let s = 0; s < 10; s++) { g.pending = []; g.dlc = undefined; setRandom(srng(s)); deadline(g); expect(g.pending.some(e => e.c.k === 'depart')).toBe(false); }
    const best = [...g.sq].sort((a, b) => b.r - a.r)[0]; best.mor = 20;
    for (let s = 0; s < 40 && !g.pending.some(e => e.c.k === 'depart'); s++) { g.pending = []; g.dlc = undefined; setRandom(srng(s)); deadline(g); }
    setRandom(Math.random);
    g.pending = g.pending.filter(e => e.c.k === 'depart');
    expect(g.pending[0].c.id).toBe(best.id);
    const k = copy(g), mo = k.morale; pick(k, 'Le retenir'); expect(k.morale).toBe(mo - 1);
    const u = copy(g), w = u.sq.find(p => p.id === best.id)!.w; pick(u, 'Augmenter'); expect(u.sq.find(p => p.id === best.id)!.w).toBe(Math.round(w * 1.25 / 1e3) * 1e3);
  });
  it('le bot joue des saisons entières avec le dernier jour du mercato, sans erreur', () => {
    const s = botGame(); let n = 0;
    setRandom(srng(17));
    for (let i = 0; i < 8000; i++) {
      if (s.g && !s.g.opt!.dl) completer(s.g);
      if (s.g?.pending[0]?.id === 'dl' && s.g.pending[0].out == null) n++;
      if (botStep(s) === 'over') s.g = null;
    }
    setRandom(Math.random);
    expect(n).toBeGreaterThan(3);
  });
});
