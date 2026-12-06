import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState, Player } from '../../src/types.ts';
import { askFee, floorFee, interest, intLbl, loanedOut, loanOut, myRank, negClub, negPlayer, playTime, startNeg, type Neg } from '../../src/world/negotiation.ts';
import { dbToP, mapRole, refreshMarket, type Db, type DbRow } from '../../src/world/market.ts';
import { scoutFind } from '../../src/world/scouting.ts';
import { findP } from '../../src/world/transfers.ts';
import { val } from '../../src/world/players.ts';
import { LVL } from '../../src/data/football.ts';
import { gameHarness } from './game.ts';

// Crochets : la négociation en cours (variable globale neg) et la base de vrais joueurs (DB) de l'ancien code
const HOOK = 'function __getNeg(){return neg}function __setNeg(n){neg=n}function __setDB(d){DB=d}';
const NAMES = ['refreshMarket', 'dbToP', 'mapRole', 'interest', 'intLbl', 'playTime', 'myRank', 'floorFee', 'askFee', 'startNeg', 'negClub',
  'negPlayer', 'loanOut', 'loanedOut', 'scoutFind', 'findP', '__getNeg', '__setNeg', '__setDB'];
const { L, snapshots, same } = gameHarness(NAMES, HOOK);

const BASE = [...snapshots(81, 900, 45, g => g.market && g.market.length && g.sq.length), ...snapshots(82, 900, 45, g => g.market && g.market.length && g.sq.length)];

/** Petite base de vrais joueurs fabriquée à partir des joueurs du monde (championnats français et étrangers) */
function fakeDb(g: GameState): Db {
  const NAT = ['Sénégal', 'Brésil', 'Pologne', 'Belgique', 'Suisse', 'France', null, 'Argentine', 'Croatie'];
  const RS = ['CB, LB', 'ST/CF', 'GK', 'RW RM', 'CDM,CM', 'xx', null, 'LW'];
  const LG = ['National', 'Ligue 2', 'Ligue 1', 'LaLiga', 'Serie A', 'Liga Portugal'];
  const pl: DbRow[] = Object.values(g.clubs).flatMap(c => c.sq).slice(0, 400).map((p, k) =>
    [p.n, 'Club ' + (k % 30), LG[k % 6], p.pos, 17 + k % 19, p.r, k % 7 ? p.pot : null, NAT[k % 9], k % 3 ? p.o!.map(v => v + p.r) : null, 1000 + k,
      k % 4 ? val(p) * (.5 + (k % 5) / 4) : 0, k % 5 ? Math.round(p.w / 52) : 0, RS[k % 8]] as DbRow);
  return { pl, map: ['National', 'Ligue 2', 'Ligue 1'] };
}

/**
 * Variantes : notre rival au marché, Europe, médias, DNCG (surveillance, interdiction, plafond), hiver (prix +15 %),
 * classement tête ou queue, ambitions déjà fixées, base de vrais joueurs utilisée.
 */
function variant(g: GameState, i: number): GameState {
  const h: GameState = plain(g);
  const m = h.market![i % h.market!.length];
  if (i % 3 === 0 && m.cid !== 'ABR') h.rival = m.cid;
  if (i % 4 === 1) h.eu = { comp: 'LE', pts: 0, md: 0, alive: true, hist: [], stage: 'lp' };
  h.media = [20, 50, 80][i % 3];
  h.dncg = i % 5 === 1 ? { cap: 0, ban: false } : i % 5 === 2 ? { cap: 0, ban: true } : i % 5 === 3 ? { cap: 1, ban: false } : null;
  if (h.dncg && h.dncg.cap) h.dncg.cap = Math.round((h.sq.reduce((a, p) => a + p.w, 0) + h.coach.sal) * 1.05);
  if (i % 2 && h.cal) { const e = h.cal[h.ci!]; e.d = typeof e.d === 'number' ? new Date(h.year + 1, 0, 15, 12).getTime() : `${h.year + 1}-01-15`; }
  if (h.tab && h.tab[h.div] && i % 3 === 1) Object.values(h.tab[h.div]).forEach((r, k) => { r.P = 5; r.pts = k === 0 ? 0 : 3 * k; });
  h.useDb = i % 2 === 0;
  h.sq.forEach((p, k) => { p.mor = 20 + (k * 13) % 70; });
  return h;
}
const SNAPS = BASE.map(variant);
const DBS = SNAPS.map(fakeDb);

/** Joueurs à tester : le marché, les 3 meilleurs de quelques clubs, deux libres, deux des nôtres (prolongation) */
const targets = (g: GameState): [string, string][] =>
  [...g.market!.map(m => [m.cid, m.id] as [string, string]),
    ...Object.values(g.clubs).filter(c => c.div === g.div).slice(0, 4).flatMap(c => [...c.sq].sort((a, b) => b.r - a.r).slice(0, 3).map(p => [c.id, p.id] as [string, string])), ...g.free.slice(0, 2).map(p => ['FREE', p.id] as [string, string]), ...g.sq.slice(0, 2).map(p => ['ME', p.id] as [string, string])];

/** Suite d'offres : au club (fractions du prix demandé), puis au joueur (fractions de sa demande) */
const CLUB = [[.6, .9, 1, 1.6], [1.6], [.86, .95, 1], [1.05], [.7, .73, .76, 1.2]], PLAY = [[.8, 1, 1, 1.1], [1.2, 1.2], [.9, .95, 1.05, 1.1], [1]];

describe('Mercato de notre club : identique à l’original', { timeout: 300_000 }, () => {
  it(`assez de photos réelles (${BASE.length})`, () => expect(BASE.length).toBeGreaterThanOrEqual(8));

  it('nouvelles offres du marché, avec ou sans base de vrais joueurs', () => {
    SNAPS.forEach((g, i) => {
      const [b, a] = same(g, 100 + i, () => { L.__setDB(DBS[i]); L.refreshMarket(); L.__setDB(null); }, G => refreshMarket(G, DBS[i]));
      expect(b).toEqual(a);
    });
  });

  it('vrais joueurs de la base : conversion et postes', () => {
    const rows = DBS[0].pl.slice(0, 200);
    const [b, a] = same(SNAPS[0], 150, () => [rows.map(L.dbToP), ['gk', 'CB', 'lwb', 'CAM', 'rf', 'AT', 'zz', '', null, 7].map(L.mapRole)],
      () => [rows.map(dbToP), ['gk', 'CB', 'lwb', 'CAM', 'rf', 'AT', 'zz', '', null, 7].map(mapRole)], false);
    expect(b).toEqual(a);
  });

  it('intérêt, temps de jeu, classement, prix plancher et prix demandé', () => {
    SNAPS.forEach((g, i) => {
      const t = targets(g);
      const [b, a] = same(g, 200 + i,
        G => [L.myRank(), t.map(([cid, id]) => { const p = cid === 'ME' ? G.sq.find((x: Player) => x.id === id) : L.findP(cid, id); return [L.interest(p, cid), L.floorFee(p, cid), L.askFee(p, cid), L.playTime(p)]; }), [0, 24, 25, 39, 40, 54, 55, 69, 70].map(L.intLbl)],
        G => [myRank(G), t.map(([cid, id]) => { const p = cid === 'ME' ? G.sq.find(x => x.id === id)! : findP(G, cid, id)!; return [interest(G, p, cid), floorFee(G, p, cid), askFee(G, p, cid), playTime(G, p)]; }), [0, 24, 25, 39, 40, 54, 55, 69, 70].map(intLbl)]);
      expect(b).toEqual(a);
    });
  });

  it('négociations complètes : club, joueur, contre-propositions, refus, concurrent, DNCG, signature, prolongation', () => {
    let signed = 0, done = 0;
    SNAPS.forEach((g, i) => targets(g).forEach(([cid, id], j) => {
      const fc = CLUB[(i + j) % 5], fp = PLAY[(i + 2 * j) % 4], disc = j % 5 === 0 ? .8 : undefined, inst = j % 3 !== 0, yrs = j % 4 === 1 ? 1 : 0;
      const run = (begin: () => unknown, get: () => Neg, club: (f: number) => void, pl: (f: number) => void) => {
        begin();
        const tr: unknown[] = [];
        const n = get(); if (!n) return tr;
        n.inst = inst; if (yrs) n.yrs = yrs;
        let a = 0, b = 0;
        for (let k = 0; k < 8 && get().stage !== 'done'; k++) {
          if (get().stage === 'club') club(fc[Math.min(a++, fc.length - 1)]); else pl(fp[Math.min(b++, fp.length - 1)]);
          tr.push(plain(get()));
        }
        return tr;
      };
      let neg: Neg | undefined;
      const [B, A] = same(g, 1000 + i * 40 + j,
        () => { L.__setNeg(null); return run(() => L.startNeg(cid, id, disc), () => L.__getNeg(), L.negClub, L.negPlayer); },
        G => run(() => { neg = startNeg(G, cid, id, disc); }, () => neg!, f => negClub(G, neg!, f), f => negPlayer(G, neg!, f)));
      expect(B).toEqual(A);
      const last = ((B as [unknown[], GameState])[0]).at(-1) as Neg | undefined;
      if (last?.msg === 'Signature !') signed++;
      if (last?.stage === 'done') done++;
    }));
    // des signatures et des échecs (le test couvre les deux issues)
    expect(signed).toBeGreaterThan(10);
    expect(done - signed).toBeGreaterThan(10);
  });

  it('rapports des recruteurs avec la base de vrais joueurs, prêts de nos joueurs', () => {
    SNAPS.forEach((g, i) => {
      const s = { id: 's', n: 'R', lv: 1 + i % 5, sal: 1, reg: ['af', 'sa', 'ee', 'be'][(i >> 1) % 4], wk: 0 };
      const [b, a] = same(g, 300 + i,
        G => { L.__setDB(DBS[i]); const r = [L.scoutFind(s), L.scoutFind(s)]; L.__setDB(null); L.loanOut(G.sq[G.sq.length - 1]); L.loanOut(G.sq[0]); return [r, L.loanedOut()]; },
        G => { const r = [scoutFind(G, s, DBS[i]), scoutFind(G, s, DBS[i])]; loanOut(G, G.sq[G.sq.length - 1]); loanOut(G, G.sq[0]); return [r, loanedOut(G)]; });
      expect(b).toEqual(a);
    });
  });
});

describe('Mercato de notre club : règles (sens)', { timeout: 120_000 }, () => {
  it('intérêt entre 0 et 100, joueur libre sans indemnité, prix plus élevé en hiver', () => {
    SNAPS.forEach(g => {
      const h: GameState = plain(g);
      targets(h).forEach(([cid, id]) => {
        const p = cid === 'ME' ? h.sq.find(x => x.id === id)! : findP(h, cid, id)!, I = interest(h, p, cid);
        expect(I.s).toBeGreaterThanOrEqual(0); expect(I.s).toBeLessThanOrEqual(100);
        if (cid === 'FREE') expect(floorFee(h, p, cid)).toBe(0);
        expect(interest(h, p, cid)).toEqual(I); // même joueur, même saison : même intérêt
      });
    });
    const h: GameState = plain(BASE[0]), [cid, id] = h.market!.find(m => m.cid === 'ABR') ? ['ABR', h.market!.find(m => m.cid === 'ABR')!.id] : [h.market![0].cid, h.market![0].id];
    const p = findP(h, cid, id)!, e = h.cal![h.ci!];
    e.d = typeof e.d === 'number' ? new Date(h.year, 8, 10, 12).getTime() : `${h.year}-09-10`; const sum = floorFee(h, p, cid);
    e.d = typeof e.d === 'number' ? new Date(h.year + 1, 0, 10, 12).getTime() : `${h.year + 1}-01-10`; const win = floorFee(h, p, cid);
    if (sum > 0) expect(win).toBeGreaterThan(sum);
  });
  it('signature : le joueur rejoint notre effectif et quitte son club, la caisse paie ; interdiction de la DNCG respectée', () => {
    let seen = 0;
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g); h.dncg = null;
      setRandom(srng(i));
      for (const m of [...h.market!]) {
        const n = startNeg(h, m.cid, m.id);
        if (!n || n.stage === 'done') continue;
        const c0 = h.cash, n0 = h.sq.length;
        for (let k = 0; k < 6 && (n.stage as string) !== 'done'; k++) n.stage === 'club' ? negClub(h, n, 2) : negPlayer(h, n, 1.3);
        if (n.msg === 'Signature !') {
          seen++;
          expect(h.sq.length).toBe(n0 + 1);
          expect(h.sq.some(p => p.id === m.id)).toBe(true);
          expect(findP(h, m.cid, m.id)).toBeFalsy();
          expect(h.cash).toBeLessThan(c0);
          expect(h.market!.some(x => x.id === m.id)).toBe(false);
        }
      }
      setRandom(Math.random);
      const k: GameState = plain(g); k.dncg = { cap: 0, ban: true };
      const m = k.market!.find(x => x.cid !== 'ABR' && x.cid !== 'FREE');
      if (m) { const n = startNeg(k, m.cid, m.id); if (n && n.stage === 'club') { negClub(k, n, 3); expect(n.stage).toBe('club'); expect(n.msg).toMatch(/DNCG/); } }
    });
    expect(seen).toBeGreaterThan(5);
  });
  it('marché : 12 joueurs français au plus (dont 4 titulaires) et 4 étrangers, au niveau de la division', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g); setRandom(srng(i)); refreshMarket(h); setRandom(Math.random);
      const fr = h.market!.filter(m => m.cid !== 'ABR'), ab = h.market!.filter(m => m.cid === 'ABR');
      expect(ab).toHaveLength(4); expect(h.abroad).toHaveLength(4);
      expect(fr.length).toBeLessThanOrEqual(12); expect(fr.filter(m => m.key).length).toBeLessThanOrEqual(4);
      fr.forEach(m => expect(Math.abs(findP(h, m.cid, m.id)!.r - LVL[h.div])).toBeLessThanOrEqual(8));
    });
  });
});
