import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { buildCal, buildWorld, completer, DEFAULT_SETUP, migrate, newGame, startSeason, type Setup } from '../../src/season/newgame.ts';
import type { Db, DbRow } from '../../src/world/market.ts';
import { val } from '../../src/world/players.ts';
import { cSty } from '../../src/world/ourclub.ts';
import { gameHarness } from './game.ts';

// Crochets : photo de la partie avant chaque début de saison ; paramétrage (setup) et base (DB) de l'ancien code
const HOOK = 'var __ss=[];const __sS=startSeason;startSeason=function(){__ss.push(JSON.parse(JSON.stringify(G)));return __sS()};'
  + 'function __takeSS(){const e=__ss;__ss=[];return e}function __setSetup(s){setup=s}function __setDB(d){DB=d}';
const { game, L, same } = gameHarness(['newGame', 'buildWorld', 'buildCal', 'startSeason', 'migrate', '__takeSS', '__setSetup', '__setDB'], HOOK);

function starts(seed: number, steps: number): GameState[] {
  game.setRandom(srng(seed)); game.setG(null);
  for (let i = 0; i < steps; i++) if (game.L.botStep() === 'over') game.setG(null);
  return game.L.__takeSS().filter((g: GameState) => g && g.L);
}
const BASE = [...starts(91, 1500), ...starts(92, 1500)];

/** Base de vrais joueurs fabriquée : clubs français de 12 à 26 joueurs (ceux de moins de 14 sont ignorés) et étrangers */
function fakeDb(g: GameState, k0 = 0): Db {
  const LG = ['National', 'Ligue 2', 'Ligue 1', 'LaLiga'];
  const all = Object.values(g.clubs).flatMap(c => c.sq);
  const pl: DbRow[] = [];
  for (let c = 0; c < 130; c++) {
    const n = 12 + (c * 5 + k0) % 15;
    for (let j = 0; j < n; j++) {
      const p = all[(c * 31 + j * 7 + k0) % all.length], k = c * 40 + j;
      pl.push([p.n, 'Vrai club ' + c, LG[c % 4], p.pos, p.age, p.r, k % 7 ? p.pot : null, k % 3 ? 'France' : 'Belgique', k % 2 ? p.o!.map(v => v + p.r) : null, k,
        k % 4 ? val(p) : 0, k % 5 ? Math.round(p.w / 52) : 0, ['CB', 'ST', 'GK', null][k % 4]] as DbRow);
    }
  }
  return { pl, map: ['National', 'Ligue 2', 'Ligue 1'] };
}
const DB = fakeDb(BASE[0]);

/** Nouvelle partie, ancienne et nouvelle, même graine : les deux états complets */
function both(setup: Setup, db: Db | null, seed: number): [GameState, GameState] {
  game.setRandom(srng(seed)); game.setG(null); L.__setSetup(setup); L.__setDB(db);
  L.newGame();
  const A = plain(game.getG()) as GameState; delete A.saved;
  L.__setDB(null);
  setRandom(srng(seed));
  const B = plain(newGame(setup, db)) as GameState;
  setRandom(Math.random);
  return [B, A];
}

/**
 * Variantes du début de saison : qualifié en Europe, échéances de transferts, effectif trop court (jeunes de la réserve),
 * prix de référence de la saison passée différent, sponsors à créer, rival parti, base de vrais joueurs.
 */
function variant(g: GameState, i: number): GameState {
  const h: GameState = plain(g);
  delete h.saved;
  h.euNext = [null, 'LDC', 'LE', 'LC'][i % 4];
  h.dues.push({ s: h.season, amt: 300000, lbl: 'A' }, { s: h.season + 1, amt: 100000, lbl: 'B' });
  if (i % 2) h.recv.push({ s: h.season, amt: 250000, lbl: 'C' });
  if (i % 3 === 0) h.sq = h.sq.slice(0, 10 + i % 6);
  if (i % 3 === 1) h.lastRef = DIV_REF[(h.div + 1) % 3];
  if (i % 2) h.price = 55 + 3 * i;
  if (i % 5 === 2) delete h.spons;
  if (i % 4 === 3) h.rival = 'parti';
  h.useDb = i % 2 === 0;
  return h;
}
const DIV_REF = [10, 16, 30];
const SNAPS = BASE.map(variant);

describe('Création d’une partie et début de saison : identiques à l’original', { timeout: 300_000 }, () => {
  it(`assez de débuts de saison réels (${BASE.length})`, () => expect(BASE.length).toBeGreaterThanOrEqual(6));

  it('nouvelle partie : chaque profil, chaque couleur, nom vide, difficulté', () => {
    for (let i = 0; i < 12; i++) {
      const s: Setup = { ...DEFAULT_SETUP, p: i % 3, c: i % 6, name: ['Olympique Test', '  ', ''][i % 3], city: i % 4 ? 'Lormont ' : ' ', diff: [undefined, 0, 1, 2][i % 4], motto: 'Allez', cr: { sh: i, pat: 0, sym: 1, jp: 0 } };
      const [b, a] = both(s, null, 10 + i);
      expect(b).toEqual(a);
    }
  });

  it('nouvelle partie avec la base de vrais joueurs : monde réel, et reprise d’un vrai club dans chaque division', () => {
    const rcs = ['', 'Vrai club 0', 'Vrai club 1', 'Vrai club 2', 'Vrai club 3', 'Vrai club 99', 'Vrai club 125', 'Vrai club 122'];
    rcs.forEach((rc, i) => {
      const db = fakeDb(BASE[0], i);
      const [b, a] = both({ ...DEFAULT_SETUP, p: i % 3, rc, use: i !== 5 }, db, 50 + i);
      if (rc && i !== 5) expect(b.club.name).toBe(rc);
      expect(b).toEqual(a);
    });
  });

  it('partie créée avant la correction (19 clubs dans notre division) : le plus faible s’en va au début de saison', () => {
    SNAPS.slice(0, 6).forEach((g, i) => {
      const h: GameState = plain(g), x = Object.keys(h.clubs).find(id => h.clubs[id].div === (h.div + 1) % 3)!;
      h.L[h.div].push('extra'); h.clubs.extra = { ...plain(h.clubs[x]), id: 'extra', n: 'Club en trop', div: h.div, s: i % 2 ? 1 : 99 };
      const [b, a] = same(h, 400 + i, () => L.startSeason(), G => startSeason(G));
      expect(b).toEqual(a);
      const after = (b as [unknown, GameState])[1];
      after.L.forEach(l => expect(l).toHaveLength(18));
      expect(after.L[after.div]).toContain('ME');
      expect(Object.keys(after.clubs)).toHaveLength(53);
      expect('extra' in after.clubs).toBe(i % 2 === 0); // le plus faible part : le club en trop (s = 1) ou un autre
      expect(after.L[after.div]).toContain(after.rival);
    });
  });

  it('début de saison, sur des parties réelles et les variantes', () => {
    [...BASE, ...SNAPS].forEach((g, i) => {
      const db = g.useDb ? DB : null;
      const [b, a] = same(g, 100 + i, () => { L.__setDB(db); L.startSeason(); L.__setDB(null); }, G => startSeason(G, db));
      expect(b).toEqual(a);
    });
  });

  it('monde seul (avec et sans base), calendriers de 2026 à 2065, migration des sauvegardes v3', () => {
    SNAPS.slice(0, 6).map(g => { const h: GameState = plain(g); h.useDb = true; return h; }).forEach((g, i) => {
      // la base, et un club repris dans notre division ou dans une autre
      const db = i < 5 ? DB : null, rc = ['', 'Vrai club 1', 'Vrai club 2', 'Vrai club 0', 'Vrai club 121', ''][i];
      const [b, a] = same(g, 200 + i, () => { L.__setDB(db); L.buildWorld(rc); L.__setDB(null); }, G => buildWorld(G, db, rc));
      expect(b).toEqual(a);
    });
    const years = Array.from({ length: 40 }, (_, k) => 2026 + k);
    expect(plain(years.map(buildCal))).toEqual(plain(years.map(L.buildCal)));
    const olds = [null, { cash: 5 }, { v: 3, cash: 7, tuto: 3 }, { v: 3, cash: 1, opt: { live: false }, fin: [1], sea: { rev: 1 }, diff: 0 }, { v: 4, cash: 2 }];
    expect(plain(olds.map(o => migrate(plain(o) as unknown as GameState)))).toEqual(plain(olds.map(o => L.migrate(plain(o)))));
  });
  it('migrate : sauvegarde d’avant les styles de jeu et les postes détaillés (entraîneur sans sty, joueurs sans ro), comme l’original', () => {
    BASE.slice(0, 8).forEach((b, k) => {
      const old = plain(b); delete old.coach.sty; delete old.coach.ps; old.coach.f = '4-4-2';
      const all = [...old.sq, ...Object.values(old.clubs as Record<string, any>).flatMap((c: any) => c.sq), ...old.free];
      all.forEach((p: any, i: number) => { if (i % 3 === k % 3) { delete p.ro; delete p.r2; } });
      game.setRandom(srng(500 + k)); const a = L.migrate(plain(old));
      setRandom(srng(500 + k)); const c = migrate(plain(old)); setRandom(Math.random);
      expect(plain(c), `partie ${k}`).toEqual(plain(a));
    });
  });
});

describe('Création d’une partie : règles (sens)', { timeout: 120_000 }, () => {
  it('une vieille sauvegarde reçoit le style de son entraîneur au chargement ; ensuite, l’afficher ne tire plus au hasard', () => {
    const old = plain(BASE[0]); delete old.coach.sty; delete old.coach.ps; old.sq.forEach((p: any) => { delete p.ro; delete p.r2; });
    const g = migrate(old)!;
    expect(g.coach.sty).toBeTruthy();
    expect(g.coach.ps).toBeTruthy();
    expect(g.sq.every(p => p.ro)).toBe(true);
    let draws = 0; setRandom(() => { draws++; return .5; });
    const before = JSON.stringify(g); cSty(g); cSty(g);
    setRandom(Math.random);
    expect(draws).toBe(0);
    expect(JSON.stringify(g)).toBe(before);
    // une sauvegarde récente : migrate ne change rien
    const recent = plain(BASE[1]); expect(plain(migrate(plain(recent)))).toEqual(recent);
  });
  it('completer : sponsors, stade, play-offs journée par journée et personnages d’une vieille partie, une seule fois', () => {
    // partie neuve (newGame ne crée ni le stade ni les personnages) mise au format d’une vieille sauvegarde : sans sponsors,
    // play-offs en une seule date 'PO' (5 jours après le premier tour d’aujourd’hui)
    setRandom(srng(3)); const old = plain(newGame(DEFAULT_SETUP)) as any; setRandom(Math.random); delete old.spons; delete old.inf; delete old.npc;
    const ip = old.cal.findIndex((e: any) => e.t === 'P'), d0 = old.cal[ip].d, n0 = old.cal.length;
    old.cal.splice(ip, 5, { t: 'PO', d: d0 + 5 * 864e5 });
    setRandom(srng(7)); const g = completer(old) as any; setRandom(Math.random);
    expect(Object.keys(g.spons.c).length).toBeGreaterThan(0);
    expect(Object.keys(g.inf.st)).toEqual(['O', 'E', 'N', 'S']);
    expect(Object.values(g.inf.st).reduce((a: number, x: any) => a + x.cap, 0)).toBe(g.cap);
    expect(g.cal).toHaveLength(n0);
    expect(g.cal.slice(ip).map((e: any) => e.t + (e.k || ''))).toEqual(['P1', 'P2', 'P3', 'P4', 'END']);
    expect(g.cal[ip].d).toBe(d0); expect(g.cal[ip + 4].d - g.cal[ip].d).toBe(14 * 864e5);
    expect(Object.keys(g.npc).length).toBeGreaterThan(3);
    // une seconde fois, ou sur une partie récente : rien ne change, aucun tirage au hasard
    let draws = 0; setRandom(() => { draws++; return .5; });
    const a = JSON.stringify(g); completer(g);
    setRandom(Math.random);
    expect(draws).toBe(0); expect(JSON.stringify(g)).toBe(a);
  });
  it('18 clubs par division, notre club dans la sienne, 25 joueurs libres, académie selon le centre de formation', () => {
    for (let i = 0; i < 6; i++) {
      setRandom(srng(i));
      // avec la base (plus de 18 vrais clubs par championnat), notre club inventé ou un vrai club repris
      const g = newGame({ ...DEFAULT_SETUP, p: i % 3, rc: ['', '', 'Vrai club 1', 'Vrai club 0', '', 'Vrai club 2'][i] }, i % 2 || i === 2 ? DB : null);
      setRandom(Math.random);
      g.L.forEach(l => { expect(l).toHaveLength(18); expect(new Set(l).size).toBe(18); });
      expect(g.L[g.div]).toContain('ME');
      expect(g.L.flat().filter(x => x === 'ME')).toHaveLength(1);
      expect(g.free.length).toBeLessThanOrEqual(60); // 25 au départ, puis le mercato d’été des clubs IA
      expect(g.acad.length).toBe(4 + g.form * 2);
      expect(g.sq.length).toBeGreaterThanOrEqual(17);
      expect(g.rival).not.toBe('ME');
      expect(g.L[g.div]).toContain(g.rival);
      expect(g.modal!.k).toBe('obj');
    }
  });
  it('calendrier : 34 journées dans l’ordre, du samedi, coupe et Europe intercalées, play-offs puis fin de saison', () => {
    for (let y = 2026; y < 2046; y++) {
      const c = buildCal(y), lg = c.filter(e => e.t === 'L');
      expect(lg.map(e => e.r)).toEqual([...Array(34).keys()]);
      lg.forEach(e => expect(new Date(e.d).getDay()).toBe(6));
      expect(c.filter(e => e.t === 'C')).toHaveLength(10);
      expect(c.filter(e => e.t === 'E' && e.k === 'lp')).toHaveLength(8);
      expect(c.slice(-5).map(e => e.t)).toEqual(['P', 'P', 'P', 'P', 'END']);
      for (let k = 1; k < c.length; k++) expect(c[k].d as number).toBeGreaterThanOrEqual(c[k - 1].d as number);
    }
  });
  it('début de saison : 17 joueurs au moins, échéances payées et retirées, prime européenne', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g), c0 = h.cash;
      setRandom(srng(i)); startSeason(h); setRandom(Math.random);
      expect(h.sq.length).toBeGreaterThanOrEqual(17);
      expect(h.dues.every(x => (x.s as number) > h.season)).toBe(true);
      expect(h.recv.every(x => (x.s as number) > h.season)).toBe(true);
      if (g.euNext) expect(h.eu!.comp).toBe(g.euNext);
      expect(h.price).toBeGreaterThanOrEqual(5);
      expect(Number.isFinite(h.cash - c0)).toBe(true);
    });
  });
});
