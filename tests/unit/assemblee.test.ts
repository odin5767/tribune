import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { DIV } from '../../src/data/football.ts';
import { choose, E } from '../../src/events/dossiers.ts';
import { agDemande, assemblee } from '../../src/events/assemblee.ts';
import { botGame, botStep } from '../../src/season/bot.ts';

// Assemblée générale des actionnaires (étape 6, réglage g.opt.ag) : vote en fin de saison, avertissement, révocation au
// deuxième vote perdu, dossier « ag » (dividende, recapitalisation, projet).
const fresh = (seed = 5): GameState => { setRandom(srng(seed)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); g.tuto = 2; g.modal = null; g.pending = []; setRandom(Math.random); return g; };
const vote = (g: GameState, met: boolean, seed = 1) => { const lines: string[] = []; setRandom(srng(seed)); const r = assemblee(g, met, lines); setRandom(Math.random); return { r, lines }; };
const pick = (g: GameState, prefix: string) => {
  const ev = g.pending[0], ch = E[ev.id].ch(g, ev.c), i = ch.findIndex(c => c.l.startsWith(prefix));
  expect(i, prefix).toBeGreaterThanOrEqual(0);
  choose(g, i);
  return ev.out;
};

describe('Assemblée générale des actionnaires', { timeout: 120_000 }, () => {
  it('actionnaires contents et objectif atteint : plébiscite ; déçus et objectif manqué : avertissement', () => {
    const a = fresh(); a.actio = 90; a.supp = 70; a.cash = 1e6;
    const va = vote(a, true);
    expect(va.r).toBeNull(); expect(va.lines[0]).toMatch(/plébiscite/); expect(a.agl).toBe(0);
    expect(a.pending.map(e => e.id)).toEqual(['ag']);
    const b = fresh(); b.actio = 2; b.supp = 10; b.cash = -1e6;
    const vb = vote(b, false);
    expect(vb.r).toBeNull(); expect(vb.lines[0]).toMatch(/Avertissement/); expect(b.agl).toBe(1);
  });
  it('deuxième vote perdu de suite : révocation ; un vote gagné entre les deux remet le compteur à zéro', () => {
    const g = fresh(); g.actio = 2; g.supp = 10; g.cash = -1e6; g.agl = 1;
    expect(vote(g, false).r).toMatch(/démettent/);
    const h = fresh(); h.actio = 10; h.cash = -1e6; h.agl = 1; h.actio = 95; h.cash = 1e6;
    expect(vote(h, true).r).toBeNull(); expect(h.agl).toBe(0);
  });
  it('le poids de l’actionnaire principal (recapitalisations) durcit le vote', () => {
    const p = (agp: number) => { const g = fresh(); g.actio = 50; g.agp = agp; return +vote(g, true, 3).lines[0].match(/(\d+) %/)![1]; };
    expect(p(0) - p(2)).toBe(12);
  });
  it('dividende si la caisse est pleine, recapitalisation si elle est dans le rouge, sinon le projet', () => {
    const g = fresh(), lo = DIV[g.div].bud[0];
    g.cash = lo; expect(agDemande(g)).toEqual({ k: 'div', m: Math.round(Math.min(lo * .12, lo * .1) / 1e4) * 1e4 });
    g.cash = -1; expect(agDemande(g).k).toBe('recap');
    g.cash = lo * .1; expect(agDemande(g).k).toBe('projet');
  });
  it('les choix du dossier : dividende versé, recapitalisation acceptée (plus de poids), projet', () => {
    const lo = DIV[0].bud[0];
    const a = fresh(); a.cash = lo; a.actio = 50; a.pending = [{ id: 'ag', c: { pct: 60 } }];
    const m = agDemande(a).m; expect(E.ag.x(a, a.pending[0].c)).toContain('dividende');
    pick(a, 'Verser'); expect(a.cash).toBe(lo - m); expect(a.actio).toBe(56);
    const b = fresh(); b.cash = -5e5; b.pending = [{ id: 'ag', c: { pct: 60 } }];
    const r = agDemande(b).m; pick(b, 'Accepter'); expect(b.cash).toBe(-5e5 + r); expect(b.agp).toBe(1);
    const c = fresh(); c.cash = lo * .1; c.actio = 50; c.pending = [{ id: 'ag', c: { pct: 60 } }];
    pick(c, 'Présenter'); expect(c.actio).toBe(53);
  });
  it('le bot joue des saisons entières avec l’assemblée générale, sans erreur', () => {
    const s = botGame(); let ag = 0;
    setRandom(srng(11));
    for (let i = 0; i < 8000; i++) {
      if (s.g && !s.g.opt!.ag) completer(s.g);
      if (s.g?.pending[0]?.id === 'ag' && s.g.pending[0].out == null) ag++;
      if (botStep(s) === 'over') s.g = null;
    }
    setRandom(Math.random);
    expect(ag).toBeGreaterThan(5);
  });
});
