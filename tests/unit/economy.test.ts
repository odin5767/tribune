import { describe, expect, it } from 'vitest';
import { loadGame } from '../../scripts/legacy-vm.ts';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import { CH, ITEMS, SLOTS } from '../../src/data/economy.ts';
import { DIV } from '../../src/data/football.ts';
import type { GameState } from '../../src/types.ts';
import * as St from '../../src/economy/stadium.ts';
import * as Sp from '../../src/economy/sponsors.ts';
import * as F from '../../src/economy/finances.ts';

// ---- Des parties réelles : l'ancien jeu complet, piloté par le bot du banc, photographié en cours de route ----
const NAMES = ['lv', 'costOf', 'covN', 'licOK', 'rent', 'infUpkeep', 'infInit', 'capSum',
  'spBase', 'spOffer', 'spB2B', 'spTotal', 'spOffers', 'spInit', 'spSeason', 'eqShare',
  'playerWages', 'medSal', 'scoutSal', 'acadCost', 'wageBill', 'formB', 'money',
  'attendance', 'gateOf', 'aboSales', 'weekFin', 'projProd', 'dncgReview'];
const game = loadGame(NAMES);
const L = game.L as Record<string, any>;

function snapshots(seed: number, steps: number, every: number): GameState[] {
  game.setRandom(srng(seed));
  game.setG(null);
  const out: GameState[] = [];
  for (let i = 0; i < steps; i++) {
    const r = game.L.botStep();
    if (r === 'over') game.setG(null);
    const g = game.getG();
    if (i % every === 0 && g && g.spons && g.sea && g.inf && g.last) out.push(light(plain(g)));
  }
  return out;
}
/** Allège la photo (les effectifs des autres clubs ne servent pas à l'économie) : les copies sont 20 fois plus rapides */
function light(g: GameState): GameState {
  for (const c of Object.values(g.clubs)) c.sq = [];
  g.free = []; g.abroad = []; g.hist = []; g.news = [];
  return g;
}
/**
 * Le bot passif reste surtout en Ligue 3 : chaque photo est déclinée dans une autre division (notre club
 * déplacé dans G.L), propriétaire ou non de son stade, avec ou sans abonnés, contre son rival.
 */
function variant(g: GameState, i: number): GameState {
  const h: GameState = plain(g), d = (i % 3) as GameState['div'];
  h.L = h.L.map(l => l.filter(x => x !== 'ME'));
  h.L[d].push('ME'); h.div = d;
  h.inf!.own = i % 4 === 1;
  if (i % 5 === 2) h.abo = null;
  if (i % 3 === 1) h.eu = { comp: 0 };
  return h;
}
// 2 mondes, ≈ 1 saison et demie chacun (abonnés, travaux, dette, sponsors…), puis déclinés en L3, L2 et L1
const SNAPS = [...snapshots(11, 1200, 25), ...snapshots(12, 1200, 25)].map(variant);
const copy = (g: GameState): GameState => plain(g);

/**
 * Même calcul dans l'ancien code (sur une copie mise dans G) et dans le nouveau (sur une autre copie), même graine.
 * Compare le résultat et, si withState, l'état complet après coup (les fonctions modifient la partie).
 */
function same<T>(g: GameState, seed: number, old: (G: any) => T, neu: (g: GameState) => T, withState = true): [unknown, unknown] {
  const A = copy(g), B = copy(g);
  game.setG(A); game.setRandom(srng(seed));
  const a = plain(withState ? [old(A), A] : old(A));
  setRandom(srng(seed));
  const b = plain(withState ? [neu(B), B] : neu(B));
  setRandom(Math.random);
  return [b, a];
}
const noLog = ([r, g]: any) => { delete g.log; return [r, g]; };
const KINDS = ['L', 'C', 'E'] as const;

describe('Économie : identique à l’original, sur des parties réelles', { timeout: 60_000 }, () => {
  it(`assez de situations variées (${SNAPS.length} photos, plusieurs divisions)`, () => {
    expect(SNAPS.length).toBeGreaterThan(80);
    expect(new Set(SNAPS.map(g => g.div)).size).toBeGreaterThan(1);
    expect(SNAPS.some(g => g.abo && g.abo.n > 0)).toBe(true);
  });

  it('stade, sponsors, salaires, abonnements, billetterie, produits prévus (calculs sans hasard)', () => {
    const keys = [...Object.keys(ITEMS)];
    for (const g of SNAPS) {
      const [b, a] = same(g, 1,
        () => [keys.map(k => [L.lv(k), ITEMS[k].c || k === 'loge' ? L.costOf(k) : 0]), L.covN(), [0, 1, 2].map(L.licOK), L.rent(), L.infUpkeep(), L.capSum(),
          L.spBase(), L.spB2B(), L.spTotal(), L.eqShare(), L.playerWages(), L.medSal(), L.scoutSal(), L.acadCost(), L.wageBill(), L.formB(),
          [.5, .7, .9].map(L.aboSales), L.projProd(), KINDS.map(k => [0, 800, 12000].map(n => L.gateOf(n, k))),
          [-2.5e6, -8e4, 0, 340e3, 1.25e6].map(L.money)],
        G => [keys.map(k => [St.lv(G, k), ITEMS[k].c || k === 'loge' ? St.costOf(G, k) : 0]), St.covN(G), [0, 1, 2].map(d => St.licOK(G, d)), St.rent(G), St.infUpkeep(G), St.capSum(G),
          Sp.spBase(G), Sp.spB2B(G), Sp.spTotal(G), Sp.eqShare(G), F.playerWages(G), F.medSal(G), F.scoutSal(G), F.acadCost(G), F.wageBill(G), F.formB(G),
          [.5, .7, .9].map(x => F.aboSales(G, x)), F.projProd(G), KINDS.map(k => [0, 800, 12000].map(n => F.gateOf(G, n, k))),
          [-2.5e6, -8e4, 0, 340e3, 1.25e6].map(F.money)], false);
      expect(b).toEqual(a);
    }
  });

  it('affluence (championnat, coupe, Europe, derby)', () => {
    SNAPS.forEach((g, i) => {
      const opp = g.L[g.div].find(x => x !== 'ME')!;
      for (const o of [opp, g.rival ?? opp]) {
        const [b, a] = same(g, 100 + i, () => KINDS.map(k => L.attendance(o, k)), G => KINDS.map(k => F.attendance(G, o, k)), false);
        expect(b).toEqual(a);
      }
    });
  });

  it('offres de sponsors pour chaque emplacement, premiers contrats, fin de saison', () => {
    SNAPS.forEach((g, i) => {
      const slots = Object.keys(SLOTS);
      const [b, a] = same(g, 200 + i, () => slots.map(L.spOffer), G => slots.map(k => Sp.spOffer(G, k)));
      expect(b).toEqual(a);
      const [b2, a2] = same(g, 300 + i, () => L.spInit(), G => Sp.spInit(G));
      expect(b2).toEqual(a2);
      const [b3, a3] = same(g, 400 + i, () => L.spSeason(), G => { Sp.spSeason(G); });
      expect(noLog(b3)).toEqual(noLog(a3));
    });
  });

  it('bilan d’une journée (recettes, dépenses, dette, primes de victoire)', () => {
    let wins = 0;
    for (const g of SNAPS.filter(g => g.last)) {
      for (const k of ['V', 'N', 'D'] as const) {
        const h = copy(g); h.last!.k = k;
        if (k === 'V' && Object.values(h.spons!.c).some(c => c?.bon?.t === 'win')) wins++;
        const [b, a] = same(h, 1, () => L.weekFin(), G => F.weekFin(G));
        expect(b).toEqual(a);
      }
    }
    expect(wins).toBeGreaterThan(0);
  });

  it('stade de départ', () => {
    for (const g of SNAPS) { const [b, a] = same(g, 1, () => L.infInit(), G => St.infInit(G)); expect(b).toEqual(a); }
  });

  it('DNCG : budget validé, avertissement, encadrement, rétrogradation administrative', () => {
    const seen = new Set<string>();
    for (const g of SNAPS) {
      for (const cash of [g.cash, -3e5, -2e6, -20e6]) {
        for (const ratio of [.5, .69, .71, .79, .81, .84, .86, 1.4]) { // de part et d’autre de chaque seuil
          // salaires réglés pour que la masse salariale chargée fasse ce pourcentage des produits prévus
          const h = copy(g); h.cash = cash;
          const k = (ratio * F.projProd(h) / CH - h.coach.sal) / F.playerWages(h);
          h.sq.forEach(p => { p.w *= k; });
          const [b, a] = same(h, 1, () => L.dncgReview(), G => F.dncgReview(G));
          expect(b).toEqual(a);
          const r = (b as any)[0];
          seen.add('over' in r ? 'fin' : r.txt.match(/validé|avertissement|rétrogradation|encadrement/)![0]);
        }
      }
    }
    expect([...seen].sort()).toEqual(['avertissement', 'encadrement', 'fin', 'rétrogradation', 'validé']);
  });
});

// ---- Règles de bon sens (indépendantes de l'ancien code) ----
describe('Économie : règles (sens)', () => {
  const g0 = SNAPS.filter(g => g.div === 0).at(-1)!;
  const meanAtt = (g: GameState, kind: 'L' | 'C' | 'E' = 'L') => {
    setRandom(srng(5)); let s = 0; for (let i = 0; i < 200; i++) s += F.attendance(g, 'x', kind); setRandom(Math.random); return s / 200;
  };
  it('billet plus cher → moins de spectateurs, mais les abonnés viennent toujours', () => {
    const g = copy(g0); g.cap = 1e6; g.abo = { n: 1000, rev: 0 };
    const ref = DIV[g.div].ref, d = (g.price = ref * .5, meanAtt(g)), e = (g.price = ref, meanAtt(g)), f = (g.price = ref * 4, meanAtt(g));
    expect(d).toBeGreaterThan(e); expect(e).toBeGreaterThan(f);
    expect(f).toBeGreaterThanOrEqual(1000);
  });
  it('jamais plus de spectateurs que de places ; 70 % de la jauge sans licence', () => {
    const g = copy(g0); g.price = 1; g.supp = 100; g.cap = 1000;
    expect(meanAtt(g)).toBeLessThanOrEqual(1000);
    g.cap = 3000; g.div = 2; // stade trop petit pour la licence de Ligue 1
    expect(St.licOK(g, 2)).toBe(false);
    expect(meanAtt(g)).toBeLessThanOrEqual(2100);
  });
  it('l’Europe attire plus que le championnat, la coupe moins', () => {
    const g = copy(g0); g.cap = 1e6;
    expect(meanAtt(g, 'E')).toBeGreaterThan(meanAtt(g, 'L'));
    expect(meanAtt(g, 'C')).toBeLessThan(meanAtt(g, 'L'));
  });
  it('bilan d’une journée : la trésorerie bouge de recettes − dépenses, la dette baisse', () => {
    const g = copy(g0); g.debt = 2e6; g.last!.k = 'D'; const c0 = g.cash;
    F.weekFin(g);
    expect(g.cash).toBeCloseTo(c0 + g.last!.inc! - (g.last!.gate || 0) - g.last!.out!, 3);
    expect(g.debt).toBe(2e6 - 1e4);
  });
  it('34 journées = une année de charges : salaires chargés, staff, stade, médecins, recruteurs, académie', () => {
    for (const g of SNAPS) {
      const h = copy(g); h.debt = 0; h.last!.k = 'N'; h.last!.gate = 0; const c0 = h.cash;
      let rev = 0, exp = 0;
      for (let i = 0; i < 34; i++) { F.weekFin(h); rev += h.last!.inc!; exp += h.last!.out!; }
      const charges = F.wageBill(h) * CH + DIV[h.div].staff + St.infUpkeep(h) + F.medSal(h) + F.scoutSal(h) + F.acadCost(h);
      expect(exp / charges).toBeCloseTo(1, 9);
      expect((h.cash - c0) / (rev - exp)).toBeCloseTo(1, 9);
    }
  });
  it('les charges sociales comptent dans le ratio de la DNCG (salaires × 1,42)', () => {
    const g = copy(g0); g.cash = 50e6; g.debt = 0; g.dues = []; g.recv = [];
    const prod = F.projProd(g), w = F.wageBill(g);
    g.sq.forEach(p => { p.w *= (0.75 * prod / 1.42) / w; });
    expect((F.dncgReview(g) as { txt: string }).txt).toMatch(/avertissement/);
  });
  it('sponsors : une offre rapporte autour de la part de l’emplacement (−25 % à +15 %, +40 % si risquée)', () => {
    const g = copy(g0); setRandom(srng(9));
    for (let i = 0; i < 300; i++) for (const k of ['maillot', 'dos', 'manche', 'short']) {
      const o = Sp.spOffer(g, k), base = Sp.spBase(g) * SLOTS[k].s * (o.risky ? 1.4 : 1);
      expect(o.a).toBeGreaterThanOrEqual(base * .75 - 500); expect(o.a).toBeLessThanOrEqual(base * 1.15 + 500);
      expect(o.y).toBeGreaterThanOrEqual(1); expect(o.y).toBeLessThanOrEqual(3);
    }
    setRandom(Math.random);
  });
});
