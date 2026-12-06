import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import * as M from '../../src/season/matchday.ts';
import * as P from '../../src/season/playoffs.ts';
import { scoutFind } from '../../src/world/scouting.ts';
import { applyProj, projLabel } from '../../src/economy/projects.ts';
import { cSty, intl, setForm, worstStarter } from '../../src/world/ourclub.ts';
import { table } from '../../src/season/standings.ts';
import { gameHarness } from './game.ts';

// Crochet : photo de la partie (et de l'étape du calendrier) avant chaque journée jouée par l'ancien jeu
const WRAP = ['playLeague', 'intlBreak', 'playCup', 'playEu', 'playPO'];
const HOOK = 'var __days=[];' + WRAP.map(f => `const __${f}=${f};${f}=function(e){__days.push(['${f}',JSON.parse(JSON.stringify(G)),JSON.parse(JSON.stringify(e??null))]);return __${f}(e)};`).join('')
  + 'function __takeDays(){const e=__days;__days=[];return e}';
const NAMES = ['injure', 'ourMatch', 'playLeague', 'intlBreak', 'playCup', 'playEu', 'nextEntry', 'cupMine', 'euMine', 'nextOpp',
  'poInit', 'poMatches', 'poInvolved', 'playPO', 'duel', 'scoutFind', 'applyProj', 'projLabel', 'setForm', 'cSty', 'worstStarter', 'intl',
  'liveQ', '__takeDays'];
const { game, L, same } = gameHarness(NAMES, HOOK);

type Day = [string, GameState, any];
function days(seed: number, steps: number): Day[] {
  game.setRandom(srng(seed)); game.setG(null);
  for (let i = 0; i < steps; i++) if (game.L.botStep() === 'over') game.setG(null);
  return game.L.__takeDays();
}
const ALL = [...days(61, 700), ...days(62, 700)];
const LEAGUE = ALL.filter(d => d[0] === 'playLeague').filter((_, i) => i % 6 === 0);
const OTHER = ALL.filter(d => d[0] !== 'playLeague');
const SNAPS = LEAGUE.map(d => d[1]);

/** Notre club change de place avec un club de la division d (listes, calendriers, classements) */
function moveMe(h: GameState, d: number): void {
  const cur = h.L.findIndex(l => l.includes('ME'));
  if (cur < 0 || cur === d) return;
  const x = h.L[d][3], i = h.L[cur].indexOf('ME');
  h.L[cur][i] = x; h.L[d][3] = 'ME';
  const tab = h.tab!, me = tab[cur].ME, rx = tab[d][x];
  delete tab[cur].ME; delete tab[d][x]; tab[cur][x] = rx; tab[d].ME = me;
  h.clubs[x].div = cur as GameState['div'];
  h.div = d as GameState['div'];
}
/** Classement de la division d refait pour que notre club y soit r-ième (les autres gardent leur ordre) */
function placeMe(h: GameState, d: number, r: number): void {
  moveMe(h, d);
  const others = table(h, d).map(t => t.id).filter(id => id !== 'ME');
  others.splice(r - 1, 0, 'ME');
  others.forEach((id, k) => Object.assign(h.tab![d][id], { pts: 100 - 3 * k, F: 40, A: 30 }));
}
/** Résultat + état + dernier match en direct, ancien et nouveau */
function compare(g: GameState, seed: number, old: (G: any) => unknown, neu: (G: GameState) => unknown) {
  const n0 = L.liveQ.length, m0 = M.liveQ.length;
  const [b, a] = same(g, seed, old, neu);
  expect(b).toEqual(a);
  expect(plain(M.liveQ.slice(m0))).toEqual(plain(L.liveQ.slice(n0)));
}

describe('Calendrier : identique à l’original', { timeout: 300_000 }, () => {
  it(`assez de journées réelles (${ALL.length}, dont ${OTHER.length} hors championnat)`, () => {
    expect(LEAGUE.length).toBeGreaterThanOrEqual(10);
    expect(new Set(OTHER.map(d => d[0])).size).toBeGreaterThanOrEqual(2);
  });

  it('journées réelles de l’ancien jeu (championnat, trêve, coupe, barrages)', () => {
    [...LEAGUE, ...OTHER].forEach(([f, g, e], i) => {
      const fn = (M as any)[f] ?? (P as any)[f];
      compare(g, 100 + i, () => L[f](e), G => fn(G, e));
    });
  });

  it('notre match : domicile, extérieur, championnat, coupe, Europe, barrage, finale neutre, en direct, rechutes', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g), opp = h.L[h.div].find(x => x !== 'ME')!;
      if (i % 2) h.opt = { live: true };
      if (i % 3 === 0) delete h.coach.sty;
      if (i % 4 === 1) h.forced = h.sq[h.sq.length - 1].id;
      h.sq.slice(0, 4).forEach(p => { p.fr = 2; p.rk = .5; });
      h.sq.slice(4, 6).forEach(p => { p.sus = 1; p.cj = 4; });
      const kinds = ['L', 'C', 'E', 'P'] as const, kind = kinds[i % 4];
      const label = i % 5 === 4 ? 'Coupe de France · Finale' : 'Essai';
      const oppId = kind === 'E' ? 'Real Ibérico' : opp;
      compare(h, 200 + i, () => L.ourMatch(oppId, 72, i % 2 === 0, kind, label), G => M.ourMatch(G, oppId, 72, i % 2 === 0, kind, label));
    });
  });

  it('championnat : recruteurs qui rendent leur rapport, chantiers inaugurés, prix trop élevé, caisse vide, joueur imposé', () => {
    LEAGUE.forEach(([, g, e], i) => {
      const h: GameState = plain(g);
      h.scouts = [{ id: 's1', n: 'Recruteur A', lv: 1 + i % 5, sal: 1, reg: 'loc', wk: 3 }, { id: 's2', n: 'Recruteur B', lv: 1 + (i + 2) % 5, sal: 1, reg: ['af', 'sa', 'ee', 'be'][i % 4], wk: 3 }];
      h.short = h.short.slice(0, 10);
      h.proj = [{ k: 'ext', st: 'N', seats: 1000, w: 1 }, { k: 'cov', st: 'E', w: 1 }, { k: ['loge', 'pel', 'train', 'form', 'buv'][i % 5], w: 1 }, { k: 'ecl', w: 5 }];
      if (i % 2) { h.price *= 2; h.cash = -1e5; }
      if (i % 3 === 0) h.forced = h.sq[0].id;
      h.med.kine = i % 4; h.sq.slice(6, 9).forEach(p => { p.inj = 1; });
      h.short = [18, 19, 20].map(wk => ({ p: h.sq[0], cid: 'ME', club: '', disc: 1, rl: 50, rh: 55, pl: 60, ph: 66, by: 'R', lv: 3, reg: 'loc', wk }));
      compare(h, 300 + i, () => L.playLeague(e), G => M.playLeague(G, e));
    });
  });

  it('Coupe de France : chaque tour, dans chaque division', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g);
      moveMe(h, i % 3);
      h.cup = { alive: true, hist: [] };
      const k = i % 10;
      compare(h, 400 + i, () => L.playCup({ k }), G => M.playCup(G, { k }));
    });
  });

  it('Europe : phase de ligue et chaque tour à élimination, dans les trois coupes', () => {
    SNAPS.forEach((g, i) => {
      for (const [j, k] of (['lp', 'lp', 'po', 'r16', 'qf', 'sf', 'f'] as const).entries()) {
        const h: GameState = plain(g);
        const comp = ['LDC', 'LE', 'LC'][(i + j) % 3], md = k === 'lp' ? (j === 0 ? i % 8 : 5 + i % 3) : 0;
        h.eu = { comp, pts: [2, 9, 14][(i + j) % 3], md, alive: true, hist: [], stage: k === 'lp' ? 'lp' : k };
        const e = k === 'lp' ? { k, md } : { k };
        compare(h, 500 + i * 10 + j, () => L.playEu(e), G => M.playEu(G, e));
      }
    });
  });

  it('play-offs et barrages journée par journée, notre club à chaque rang concerné', () => {
    const late = SNAPS.slice(-6);
    const spots: [number, number][] = [[0, 3], [0, 4], [0, 5], [0, 6], [1, 3], [1, 4], [1, 5], [1, 16], [2, 16], [0, 1], [2, 8]];
    late.forEach((g, i) => spots.forEach(([d, r], j) => {
      const h: GameState = plain(g); placeMe(h, d, r);
      const A: GameState = plain(h), B: GameState = plain(h);
      game.setG(A); game.setRandom(srng(600 + i * 20 + j)); setRandom(srng(600 + i * 20 + j));
      const inv: unknown[][] = [[], []];
      for (let k = 1; k <= 4; k++) {
        inv[0].push(L.poInvolved(k), plain(L.poMatches(k)));
        L.playPO(k);
        inv[1].push(P.poInvolved(B, k), plain(P.poMatches(B, k)));
        P.playPO(B, k);
      }
      setRandom(Math.random);
      expect(plain([inv[1], B])).toEqual(plain([inv[0], A]));
    }));
  });

  it('prochaine étape, prochain adversaire, recruteurs, chantiers, style de l’entraîneur, internationaux', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g);
      if (i % 2) delete h.coach.sty;
      const s = { id: 's', n: 'R', lv: 1 + i % 5, sal: 1, reg: ['loc', 'af', 'sa', 'ee', 'be'][i % 5], wk: 0 };
      const pj = [{ k: 'ext', st: 'S', seats: 1000, w: 0 }, { k: 'pel', w: 0 }, { k: 'loge', w: 0 }];
      compare(h, 700 + i,
        G => [L.nextEntry(), L.nextOpp(), !!L.cupMine({ k: i % 10 }), !!L.euMine({ k: 'lp', md: 1 }), L.scoutFind(s), L.scoutFind(s),
          pj.map(p => L.projLabel(p)), pj.forEach(L.applyProj), L.cSty(), L.setForm(), ['G', 'D', 'M', 'A'].map(L.worstStarter), G.sq.map(L.intl)],
        G => [M.nextEntry(G), M.nextOpp(G), M.cupMine(G, { k: i % 10 }), M.euMine(G, { k: 'lp', md: 1 }), scoutFind(G, s), scoutFind(G, s),
          pj.map(p => projLabel(G, p)), pj.forEach(p => applyProj(G, p)), cSty(G), setForm(G), (['G', 'D', 'M', 'A'] as const).map(l => worstStarter(G, l)), G.sq.map(intl)]);
    });
  });

  it('blessures (médecin, kiné, centre d’entraînement, rechutes), sélections, seuils de la phase de ligue européenne', () => {
    SNAPS.slice(0, 3).forEach((g, i) => {
      const h: GameState = plain(g); h.med.doc = 1 + i % 3;
      compare(h, 800 + i, G => Array.from({ length: 200 }, (_, k) => L.injure(G.sq[k % G.sq.length], 1, 10, k % 2)),
        G => Array.from({ length: 200 }, (_, k) => M.injure(G, G.sq[k % G.sq.length], 1, 10, k % 2)));
    });
    const h: GameState = plain(SNAPS[0]), opp = h.L[h.div].find(x => x !== 'ME')!;
    h.train = 3; h.med.kine = 2;
    compare(h, 810, G => { for (let k = 0; k < 300; k++) { G.sq.forEach((p: any) => { p.fit = 30; p.inj = 0; }); L.ourMatch(opp, 65, k % 2 === 0, 'L', 'Essai'); } },
      G => { for (let k = 0; k < 300; k++) { G.sq.forEach(p => { p.fit = 30; p.inj = 0; }); M.ourMatch(G, opp, 65, k % 2 === 0, 'L', 'Essai'); } });
    SNAPS.slice(0, 3).forEach((g, i) => {
      const h: GameState = plain(g); h.sq.forEach(p => { p.r = Math.max(p.r, 72); });
      compare(h, 820 + i, G => { for (let k = 0; k < 60; k++) { G.sq.forEach((p: any) => { p.inj = 0; p.fit = 100; }); L.intlBreak(); } },
        G => { for (let k = 0; k < 60; k++) { G.sq.forEach(p => { p.inj = 0; p.fit = 100; }); M.intlBreak(G); } });
    });
    SNAPS.slice(0, 2).forEach((g, i) => ['LDC', 'LE', 'LC'].forEach(comp => {
      const md = comp === 'LC' ? 5 : 7;
      for (let pts = 0; pts <= 3 * md; pts++) {
        const h: GameState = plain(g);
        h.eu = { comp, pts, md, alive: true, hist: [], stage: 'lp' };
        compare(h, 830 + i * 100 + pts, () => L.playEu({ k: 'lp', md }), G => M.playEu(G, { k: 'lp', md }));
      }
    }));
  });
});

describe('Calendrier : règles (sens)', { timeout: 120_000 }, () => {
  it('notre match : notes entre 3,5 et 10, forme entre 30 et 100, résultat cohérent, jauge respectée', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g), opp = h.L[h.div].find(x => x !== 'ME')!;
      setRandom(srng(i)); const r = M.ourMatch(h, opp, 60, true, 'L', 'Essai'); setRandom(Math.random);
      expect(h.last!.k).toBe(r.us > r.th ? 'V' : r.us < r.th ? 'D' : 'N');
      expect(h.last!.att as number).toBeLessThanOrEqual(h.cap);
      h.sq.forEach(p => { (p.ln || []).forEach(n => { expect(n).toBeGreaterThanOrEqual(3.5); expect(n).toBeLessThanOrEqual(10); }); expect(p.fit).toBeGreaterThanOrEqual(30); expect(p.fit).toBeLessThanOrEqual(100); });
    });
  });
  it('coupe : une victoire rapporte la prime du tour, une défaite élimine', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g), c0 = h.cash; h.cup = { alive: true, hist: [] }; h.opt = { live: false };
      setRandom(srng(i)); M.playCup(h, { k: 2 }); setRandom(Math.random);
      const last = h.cup!.hist.at(-1)!;
      expect(h.cup!.alive).toBe(last.won);
      if (!last.won) expect(h.cash).toBe(c0);
    });
  });
  it('barrages : 2 montées directes, les perdants des barrages restent, un club ne monte et ne descend pas à la fois', () => {
    SNAPS.slice(-4).forEach((g, i) => {
      const h: GameState = plain(g); placeMe(h, 0, 4 + i % 3);
      setRandom(srng(i)); for (let k = 1; k <= 4; k++) P.playPO(h, k); setRandom(Math.random);
      const up = [...h.mv!.up[0], ...h.mv!.up[1]], down = [...h.mv!.down[0], ...h.mv!.down[1], ...h.mv!.down[2]];
      expect(up.filter(x => down.includes(x))).toEqual([]);
      expect(h.mv!.up[0].length).toBeGreaterThanOrEqual(2); expect(h.mv!.up[0].length).toBeLessThanOrEqual(3);
      expect(h.poRes.length).toBeGreaterThan(0); // notre club 4e à 6e de L3 joue les play-offs
    });
  });
});
