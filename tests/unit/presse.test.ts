import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { nextOpp } from '../../src/season/matchday.ts';
import { choose, E } from '../../src/events/dossiers.ts';
import { conferences, promesses, QUESTIONS } from '../../src/events/presse.ts';
import { botGame, botStep } from '../../src/season/bot.ts';
import { win } from '../../src/world/ourclub.ts';

// Conférences de presse (étape 6, réglage g.opt.presse) : avant un gros match et après trois défaites, deux questions
// (dossiers « conf ») ; promesses tenues ou trahies. Sans le réglage, rien ne change (empreintes du banc inchangées).
const fresh = (seed = 5): GameState => { setRandom(srng(seed)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); g.tuto = 2; g.modal = null; g.pending = []; return g; };
const copy = <T,>(g: T): T => JSON.parse(JSON.stringify(g));
const toLeague = (g: GameState) => { while (g.cal![g.ci!].t !== 'L') g.ci!++; g.week = 10; return g; };
const derby = () => { const g = toLeague(fresh()); g.rival = nextOpp(g)!.id; return g; };
const confs = (g: GameState) => g.pending.filter(e => e.id === 'conf');
const answer = (g: GameState, prefix: string) => {
  const ch = E[g.pending[0].id].ch(g, g.pending[0].c), i = ch.findIndex(c => c.l.startsWith(prefix));
  expect(i, prefix).toBeGreaterThanOrEqual(0);
  choose(g, i); g.pending.shift();
};

describe('Conférences de presse', { timeout: 120_000 }, () => {
  it('sans le réglage : aucune conférence, aucun tirage au hasard', () => {
    const g = derby(); delete g.opt!.presse;
    const before = JSON.stringify(g);
    setRandom(() => { throw new Error('tirage'); });
    conferences(g); promesses(g, g.ci!);
    setRandom(Math.random);
    expect(JSON.stringify(g)).toBe(before);
  });
  it('avant un derby : deux questions, la première sur le derby ; une seule conférence par étape', () => {
    const g = derby();
    setRandom(srng(1)); conferences(g); setRandom(Math.random);
    const c = confs(g);
    expect(c).toHaveLength(2);
    expect(c[0].c.q).toBe('derby');
    expect(c[1].c.q).not.toBe('derby');
    expect(c.map(x => x.c.i)).toEqual([0, 1]);
    expect(E.conf.x(g, c[0].c)).toContain('Question 1 sur 2');
    conferences(g);
    expect(confs(g)).toHaveLength(2);
  });
  it('match ordinaire : pas de conférence ; trois défaites : conférence de crise, puis pas avant 8 étapes', () => {
    const g = toLeague(fresh());
    conferences(g); expect(confs(g)).toHaveLength(0);
    g.form5 = ['V', 'D', 'D', 'D'];
    setRandom(srng(2)); conferences(g); setRandom(Math.random);
    expect(confs(g)[0].c.q).toBe('crise');
    g.pending = []; g.ci! += 3; conferences(g); expect(confs(g)).toHaveLength(0);
    g.ci! += 5; setRandom(srng(2)); conferences(g); setRandom(Math.random);
    expect(confs(g)).toHaveLength(2);
  });
  it('chaque question n’est posée que si elle a un sens', () => {
    const g = toLeague(fresh());
    g.coach.conf = 80; expect(QUESTIONS.coach.ok(g, {})).toBe(false);
    g.coach.conf = 30; expect(QUESTIONS.coach.ok(g, {})).toBe(true);
    g.price = 1; expect(QUESTIONS.prix.ok(g, {})).toBe(false);
    g.price = 999; expect(QUESTIONS.prix.ok(g, {})).toBe(true);
    expect(QUESTIONS.merc.ok(g, {})).toBe(win(g));
  });
  it('victoire promise : tenue, supporters et médias ravis ; défaite, la presse s’en souvient', () => {
    const g = toLeague(fresh()); g.supp = 50; g.media = 50; g.form5 = [];
    g.pending = [{ id: 'conf', c: { q: 'obj', r: 'choc', o: nextOpp(g)!.id, ci: g.ci, i: 0, n: 1 } }];
    answer(g, '« On va gagner');
    expect(g.prom).toEqual([{ k: 'win', ci: g.ci, o: nextOpp(g)!.id, s: g.season }]);
    for (const [k, ds, dm] of [['V', 4, 3], ['D', -5, -4], ['N', -1, 0]] as const) {
      const h = copy(g); h.last = { k, us: 1, th: 0 };
      promesses(h, h.ci!);
      expect([h.supp - g.supp, h.media - g.media], k).toEqual([ds, dm]);
      expect(h.prom).toBeUndefined();
    }
    const h = copy(g); promesses(h, h.ci! - 1); expect(h.prom).toHaveLength(1);   // pas encore joué
  });
  it('entraîneur soutenu publiquement puis limogé : actionnaires et médias le font payer', () => {
    const g = toLeague(fresh()); g.coach.conf = 30;
    g.pending = [{ id: 'conf', c: { q: 'coach', r: 'crise', ci: g.ci, i: 0, n: 1 } }];
    answer(g, '« Il a toute ma confiance');
    expect(g.coach.conf).toBe(40);
    const a = copy(g); promesses(a, null); expect(a.prom).toHaveLength(1);
    const b = copy(g); b.coach.n = 'Nouveau'; const actio = b.actio; promesses(b, null);
    expect(b.actio).toBe(actio - 5); expect(b.prom).toBeUndefined();
    const c = copy(g); c.ci! += 12; promesses(c, null); expect(c.prom).toBeUndefined();   // échéance passée, promesse tenue
  });
  it('renfort promis : vérifié à la fermeture du mercato', () => {
    const g = fresh(); while (!win(g)) g.ci!++;
    g.pending = [{ id: 'conf', c: { q: 'merc', r: 'derby', ci: g.ci, i: 0, n: 1 } }];
    answer(g, '« Un renfort');
    while (win(g)) g.ci!++;
    const a = copy(g), s0 = a.supp; promesses(a, null); expect(a.supp).toBe(s0 - 6);
    const b = copy(g); b.sq.push({ ...b.sq[0], id: 'nouveau', aca: undefined }); promesses(b, null); expect(b.supp).toBe(s0 + 2);
    expect(b.prom).toBeUndefined();
  });
  it('écourter la conférence retire les questions suivantes', () => {
    const g = derby();
    setRandom(srng(1)); conferences(g); setRandom(Math.random);
    g.pending.push({ id: 'tv', c: {} });
    answer(g, 'Écourter');
    expect(g.pending.map(e => e.id)).toEqual(['tv']);
  });
  it('le bot joue des saisons entières : conférences posées et répondues, sans erreur', () => {
    const s = botGame(); let n = 0;
    setRandom(srng(9));
    for (let i = 0; i < 6000; i++) {
      if (s.g && !s.g.opt!.presse) completer(s.g);
      if (s.g?.pending[0]?.id === 'conf' && s.g.pending[0].out == null) n++;
      if (botStep(s) === 'over') s.g = null;
    }
    setRandom(Math.random);
    expect(n).toBeGreaterThan(20);
  });
});
