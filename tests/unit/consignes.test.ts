import { describe, expect, it } from 'vitest';
import { cl, setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { nextOpp, ourMatch } from '../../src/season/matchday.ts';
import { grosMatch } from '../../src/season/consignes.ts';
import { donnerConsigne } from '../../src/actions.ts';
import { engine, oppSide } from '../../src/engine/match.ts';
import { xi, str, xiAvg } from '../../src/world/ourclub.ts';
import { CONS, type ConsigneK } from '../../src/data/football.ts';

// Consignes du président à l'entraîneur avant un gros match (étape 5) : quels matchs, effets dans le moteur
// (prudence : moins d'occasions ; pressing : plus de ballon), rotation, fatigue, réaction de l'entraîneur.
// Sans consigne, rien ne change : les empreintes du banc (npm run fingerprint) le prouvent.
const fresh = (seed = 5): GameState => { setRandom(srng(seed)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); g.tuto = 2; g.modal = null; return g; };
const copy = <T,>(g: T): T => JSON.parse(JSON.stringify(g));
/** Avance jusqu'à la prochaine journée de championnat */
const toLeague = (g: GameState) => { while (g.cal![g.ci!].t !== 'L') g.ci!++; return g; };

describe('Consignes à l’entraîneur', () => {
  it('gros match : derby, choc en haut, maintien ; pas un match ordinaire ni en début de saison', () => {
    const g = toLeague(fresh()), o = nextOpp(g)!;
    expect(grosMatch(g)).toBe(null);
    const d = copy(g); d.rival = o.id; expect(grosMatch(d)).toBe('derby');
    // classement forcé : points de chaque club (nous et l'adversaire en tête, ou en bas)
    const force = (x: GameState, meTop: boolean) => {
      const ids = Object.keys(x.tab![x.div]).filter(id => id !== 'ME' && id !== o.id);
      ids.forEach((id, i) => { x.tab![x.div][id].pts = 20 + i; });
      x.tab![x.div].ME.pts = meTop ? 100 : 0; x.tab![x.div][o.id].pts = meTop ? 99 : 1;
      return x;
    };
    const top = force(copy(g), true), bas = force(copy(g), false);
    expect(grosMatch(top)).toBe(null); // avant la 5e journée
    top.week = 10; bas.week = 10;
    expect(grosMatch(top)).toBe('choc en haut du classement');
    expect(grosMatch(bas)).toBe('match pour le maintien');
    const mid = copy(top); mid.tab![mid.div][o.id].pts = 25; // adversaire au milieu
    expect(grosMatch(mid)).toBe(null);
  });
  it('la consigne n’est acceptée que pour un gros match ; « Aucune » l’efface ; grosMatch ne touche pas la partie', () => {
    const g = toLeague(fresh()), before = JSON.stringify(g);
    grosMatch(g); expect(JSON.stringify(g)).toBe(before);
    donnerConsigne(g, 'prud'); expect(g.cons).toBeUndefined();
    g.rival = nextOpp(g)!.id;
    donnerConsigne(g, 'pres'); expect(g.cons).toEqual({ ci: g.ci, k: 'pres' });
    donnerConsigne(g, null); expect(g.cons).toBeUndefined();
  });
  it('une consigne d’une autre étape est ignorée et oubliée : même match que sans consigne', () => {
    const g = toLeague(fresh()), o = nextOpp(g)!;
    const a = copy(g), b = copy(g); b.cons = { ci: g.ci! + 1, k: 'pres' };
    setRandom(srng(4)); ourMatch(a, o.id, o.s, o.home, 'L', 'test');
    setRandom(srng(4)); ourMatch(b, o.id, o.s, o.home, 'L', 'test');
    expect(b.cons).toBeUndefined();
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });

  // Effets dans le moteur : 400 matchs avec chaque consigne, mêmes graines, contre un adversaire plus faible (le prochain)
  // et contre un plus fort (le meilleur club de la division, renforcé)
  const stats = (k: ConsigneK | null, fort: boolean) => {
    const g = toLeague(fresh()), o0 = nextOpp(g)!, top = g.L[g.div].filter(id => id !== 'ME').sort((a, b) => g.clubs[b].s - g.clubs[a].s)[0];
    const o = fort ? { id: top, s: g.clubs[top].s + 6 } : o0, N = 400;
    let us = 0, th = 0, poss = 0;
    for (let i = 0; i < N; i++) {
      setRandom(srng(1000 + i));
      const me = { name: 'Nous', me: true, f: g.coach.f, sty: g.coach.sty, xi: xi(g).filter(x => x.p).map(x => ({ p: x.p!, pos: x.pos, sl: x.sl, e: x.e })),
        bench: [], bonus: str(g) - xiAvg(g), ...(k ? { cons: k } : {}) };
      const r = engine(me as any, oppSide(o.id, o.s, g.clubs, 'Nous'), 2);
      us += r.A.g; th += r.B.g; poss += r.poss;
    }
    return { buts: (us + th) / N, ecart: (us - th) / N, poss: poss / N };
  };
  it('prudence : match fermé, utile contre plus fort ; pressing : match ouvert, utile contre plus faible', { timeout: 60000 }, () => {
    for (const fort of [false, true]) {
      const n = stats(null, fort), p = stats('prud', fort), x = stats('pres', fort);
      expect(p.buts, 'prudence : moins de buts').toBeLessThan(n.buts - .3);
      expect(x.buts, 'pressing : plus de buts').toBeGreaterThan(n.buts + .1);
      expect(x.poss, 'pressing : plus de ballon').toBeGreaterThan(n.poss + 2);
      if (fort) { expect(p.ecart, 'prudence contre plus fort').toBeGreaterThan(n.ecart + .2); expect(x.ecart).toBeLessThan(n.ecart + .1); }
      else { expect(x.ecart, 'pressing contre plus faible').toBeGreaterThan(n.ecart + .1); expect(p.ecart).toBeLessThan(n.ecart); }
    }
  });

  it('rotation : les 3 titulaires les plus fatigués ne jouent pas', () => {
    const g = toLeague(fresh()), o = nextOpp(g)!; g.rival = o.id;
    xi(g).filter(x => x.p && x.pos !== 'G').map(x => x.p!).slice(0, 4).forEach((p, i) => { p.fit = 84 + i; });
    // (le onze tient déjà compte de la fatigue : on relit les titulaires après coup)
    const tired = xi(g).filter(x => x.p && x.pos !== 'G').map(x => x.p!).sort((a, b) => a.fit! - b.fit!).slice(0, 3);
    expect(tired.every(p => p.fit! < 100)).toBe(true);
    donnerConsigne(g, 'rot');
    setRandom(srng(8)); ourMatch(g, o.id, o.s, o.home, 'L', 'test');
    tired.forEach(p => expect(g.lastXI!.has(p.id), p.n).toBe(false));
    expect(g.lastXI!.size).toBeGreaterThanOrEqual(11);
    expect(g.log[0]).toMatch(/Consigne appliquée \(rotation\).* au repos/);
  });
  it('pressing : plus de fatigue après le match', { timeout: 60000 }, () => {
    const lost = (k: ConsigneK | null) => {
      let t = 0;
      for (let i = 0; i < 40; i++) {
        const g = toLeague(fresh()), o = nextOpp(g)!; g.rival = o.id; g.sq.forEach(p => { p.fit = 100; });
        if (k) donnerConsigne(g, k);
        setRandom(srng(200 + i)); ourMatch(g, o.id, o.s, o.home, 'L', 'test');
        const pl = g.sq.filter(p => g.lastXI!.has(p.id)); t += pl.reduce((a, p) => a + 100 - p.fit!, 0) / pl.length;
      }
      return t / 40;
    };
    const n = lost(null), x = lost('pres');
    expect(x).toBeGreaterThan(n * 1.2);
  });
  it('l’entraîneur perd confiance si la consigne contredit son style et que le match n’est pas gagné', { timeout: 60000 }, () => {
    let vu = { perdu: false, gagne: false };
    for (let i = 0; i < 60 && !(vu.perdu && vu.gagne); i++) {
      const g = toLeague(fresh()), o = nextOpp(g)!; g.rival = o.id;
      g.coach.sty = 'pres'; g.coach.ps = 'pres'; g.coach.conf = 60; g.coach.ego = 50;
      donnerConsigne(g, 'prud');
      setRandom(srng(300 + i)); const r = ourMatch(g, o.id, o.s, o.home, 'L', 'test');
      if (r.rs <= 0) { vu.perdu = true; expect(g.coach.conf).toBe(cl(60 + r.rs * 2) - 9); expect(g.log[0]).toMatch(/n’a pas digéré ta consigne \(prudence\).*Confiance −9/); }
      else { vu.gagne = true; expect(g.coach.conf).toBe(62); }
    }
    expect(vu).toEqual({ perdu: true, gagne: true });
    // consigne dans son style (pressing pour un entraîneur de pressing) : pas de reproche
    for (let i = 0; i < 20; i++) {
      const g = toLeague(fresh()), o = nextOpp(g)!; g.rival = o.id;
      g.coach.sty = 'pres'; g.coach.ps = 'pres'; g.coach.conf = 60;
      donnerConsigne(g, 'pres');
      setRandom(srng(400 + i)); const r = ourMatch(g, o.id, o.s, o.home, 'L', 'test');
      expect(g.coach.conf).toBe(cl(60 + r.rs * 2));
    }
    expect(CONS.prud.contre).toContain('pres');
  });
});
