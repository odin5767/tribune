import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { liveQ, nextOpp, ourMatch } from '../../src/season/matchday.ts';
import { attendance } from '../../src/economy/finances.ts';
import { choose, E } from '../../src/events/dossiers.ts';
import { demande, grpAmbiance, grpMatch, revendications, tribunesVue } from '../../src/events/supporters.ts';
import { botGame, botStep } from '../../src/season/bot.ts';
import { win } from '../../src/world/ourclub.ts';

// Groupes de supporters (étape 6, réglage g.opt.grp) : humeurs, effets sur l'affluence et l'ambiance, banderoles et
// fumigènes, revendications (dossier « grp »), grève des encouragements, promesse de garder le joueur emblématique.
const fresh = (seed = 5): GameState => { setRandom(srng(seed)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); g.tuto = 2; g.modal = null; g.pending = []; setRandom(Math.random); return g; };
const copy = <T,>(g: T): T => JSON.parse(JSON.stringify(g));
const toLeague = (g: GameState) => { while (g.cal![g.ci!].t !== 'L') g.ci!++; return g; };
const pick = (g: GameState, prefix: string) => {
  const ev = g.pending[0], ch = E[ev.id].ch(g, ev.c), i = ch.findIndex(c => c.l.startsWith(prefix));
  expect(i, prefix).toBeGreaterThanOrEqual(0);
  choose(g, i);
  return ev.out as string;
};

describe('Groupes de supporters', { timeout: 120_000 }, () => {
  it('posés par completer, pas par newGame ; sans le réglage, aucun effet ni tirage', () => {
    setRandom(srng(5)); const n = newGame({ ...DEFAULT_SETUP }, null); setRandom(Math.random);
    expect(n.grp).toBeUndefined(); expect(n.opt!.grp).toBeUndefined();
    const g = fresh(); expect(g.grp).toEqual({ u: Math.round(g.supp + 5), f: Math.round(g.supp), a: Math.round(g.supp) });
    delete g.opt!.grp;
    expect(grpAmbiance(g)).toBe(0); expect(tribunesVue(g)).toBeNull();
    const before = JSON.stringify(g);
    setRandom(() => { throw new Error('tirage'); });
    expect(grpMatch(g, true, 1, 'x')).toEqual([]); revendications(g);
    setRandom(Math.random);
    expect(JSON.stringify(g)).toBe(before);
  });
  it('les familles remplissent le stade, les ultras font l’ambiance ; grève : avantage du terrain en moins', () => {
    const g = toLeague(fresh()), o = nextOpp(g)!;
    g.cap = 1e6; g.abo = null as never;
    const att = (f: number) => { const h = copy(g); h.grp!.f = f; setRandom(srng(1)); const a = attendance(h, o.id, 'L'); setRandom(Math.random); return a; };
    expect(att(90)).toBeGreaterThan(att(50)); expect(att(50)).toBeGreaterThan(att(10));
    g.grp!.u = 50; expect(grpAmbiance(g)).toBe(0);
    g.grp!.u = 100; expect(grpAmbiance(g)).toBeCloseTo(.6);
    g.grp!.grv = 2; expect(grpAmbiance(g)).toBeCloseTo(-.2);
  });
  it('après un match : humeurs selon le résultat (double pour les ultras en derby) ; grève qui se termine', () => {
    const g = fresh(); g.supp = 50; g.grp = { u: 50, f: 50, a: 50 };
    const v = copy(g); setRandom(srng(3)); grpMatch(v, false, 1, 'x'); setRandom(Math.random);
    expect([v.grp!.u, v.grp!.f]).toEqual([51.9, 51]);
    const d = copy(g); d.rival = 'r'; setRandom(srng(3)); grpMatch(d, false, -1, 'r'); setRandom(Math.random);
    expect(d.grp!.u).toBeCloseTo(46.2);
    const s = copy(g); s.grp!.grv = 1; setRandom(srng(3)); const ev = grpMatch(s, true, 0, 'x'); setRandom(Math.random);
    expect(ev[0].txt).toMatch(/Grève/); expect(s.grp!.grv).toBeUndefined();
  });
  it('banderoles et fumigènes (amende) dans le fil du match en direct', () => {
    const g = toLeague(fresh()), o = nextOpp(g)!; g.grp!.u = 95; g.supp = 95;
    let fan = 0, fines = 0;
    for (let s = 0; s < 60; s++) {
      const h = copy(g); h.opt!.live = true; liveQ.length = 0; setRandom(srng(s));
      const cash = h.cash; ourMatch(h, o.id, o.s, true, 'L', 'test');
      if (h.log.some(l => /Fumigènes/.test(l))) fines++;
      fan += liveQ[0].evs.filter(e => e.t === 'fan').length;
    }
    setRandom(Math.random); liveQ.length = 0;
    expect(fan).toBeGreaterThan(15);
    expect(fines).toBeGreaterThan(0);
  });
  it('un groupe mécontent présente une revendication, au plus une toutes les 10 étapes', () => {
    const g = toLeague(fresh()); g.grp = { u: 60, f: 30, a: 50 }; g.price = 999;
    revendications(g);
    expect(g.pending.map(e => e.id)).toEqual(['grp']);
    expect(g.pending[0].c).toMatchObject({ k: 'f', d: 'prix' });
    g.pending = []; g.ci! += 5; revendications(g); expect(g.pending).toHaveLength(0);
    g.ci! += 5; revendications(g); expect(g.pending).toHaveLength(1);
  });
  it('accorder, recevoir, refuser ; refus aux ultras en colère : grève des encouragements', () => {
    const g = toLeague(fresh()); while (win(g)) g.ci!++;
    g.grp = { u: 20, f: 50, a: 50 };
    const dem = demande(g, 'u'); expect(dem.d).toBe('debout');
    const a = copy(g); a.pending = [{ id: 'grp', c: { k: 'u', ...dem } }]; const cash = a.cash;
    pick(a, 'Accorder'); expect(a.cash).toBe(cash - dem.m); expect(a.grp!.deb).toBe(1); expect(a.grp!.u).toBe(35);
    const r = copy(g); r.pending = [{ id: 'grp', c: { k: 'u', ...dem } }]; pick(r, 'Recevoir'); expect(r.grp!.u).toBe(26);
    const x = copy(g); x.pending = [{ id: 'grp', c: { k: 'u', ...dem } }];
    expect(pick(x, 'Refuser')).toMatch(/grève/); expect(x.grp!.grv).toBe(3);
  });
  it('joueur emblématique promis aux ultras puis vendu : colère et grève à la fermeture du mercato', () => {
    const g = fresh(); while (!win(g)) g.ci!++;
    g.sq[0].tm = 120; g.grp = { u: 40, f: 50, a: 50 };
    const dem = demande(g, 'u'); expect(dem).toMatchObject({ d: 'garder', p: g.sq[0].id });
    g.pending = [{ id: 'grp', c: { k: 'u', ...dem } }]; pick(g, 'Promettre'); g.pending = [];
    expect(g.grp!.keep!.id).toBe(g.sq[0].id);
    while (win(g)) g.ci!++;
    const kept = copy(g); revendications(kept); expect(kept.grp!.keep).toBeUndefined(); expect(kept.grp!.grv).toBeUndefined();
    const sold = copy(g); sold.sq.shift(); revendications(sold);
    expect(sold.grp!.grv).toBe(3); expect(sold.grp!.u).toBe(25);
    expect(tribunesVue(sold)!.notes.join(' ')).toMatch(/Grève/);
  });
  it('le bot joue des saisons entières avec les groupes, sans erreur', () => {
    const s = botGame(); let n = 0;
    setRandom(srng(13));
    for (let i = 0; i < 8000; i++) {
      if (s.g && !s.g.opt!.grp) completer(s.g);
      if (s.g?.pending[0]?.id === 'grp' && s.g.pending[0].out == null) n++;
      if (botStep(s) === 'over') s.g = null;
    }
    setRandom(Math.random);
    expect(n).toBeGreaterThan(3);
  });
});
