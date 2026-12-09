import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { act, choose, clampAll, E, genEvents, onNeg, renewTerms , NOUVEAUX_DOSSIERS } from '../../src/events/dossiers.ts';
/** Dossiers de l'original (ceux ajoutés depuis, comme « offreIA », ont leurs propres tests) */
const ORIG = Object.keys(E).filter(k => !NOUVEAUX_DOSSIERS.includes(k));
import { memTxt, nm, npcInit, rel, relLbl } from '../../src/events/npc.ts';
import { fire, genCoach, hire, interim } from '../../src/world/coach.ts';
import { demand } from '../../src/world/transfers.ts';
import { kidRange, signKid, top, win, xiIds } from '../../src/world/ourclub.ts';
import { nextOpp } from '../../src/season/matchday.ts';
import { gameHarness } from './game.ts';

// Crochets : photo de la partie avant chaque tirage de dossiers ; ouverture des négociations enregistrée (pas jouée)
const HOOK = 'var __ge=[];const __gE=genEvents;genEvents=function(){__ge.push(JSON.parse(JSON.stringify(G)));return __gE()};'
  + 'function __takeGE(){const e=__ge;__ge=[];return e}'
  + 'var __negRec=null;const __sn=startNeg;startNeg=function(a,b,c){if(__negRec){__negRec.push([a,b,c]);return}return __sn(a,b,c)};'
  + 'function __negOn(){__negRec=[]}function __negOff(){const r=__negRec;__negRec=null;return r}';
const NAMES = ['E', 'genEvents', 'choose', 'clampAll', 'act', 'npcInit', 'rel', 'nm', 'memTxt', 'relLbl', 'genCoach', 'interim', 'fire', 'hire',
  'renewTerms', 'demand', 'signKid', 'kidRange', 'win', 'top', 'xiIds', '__takeGE', '__negOn', '__negOff'];
const { game, L, same } = gameHarness(NAMES, HOOK);

function weeks(seed: number, steps: number): GameState[] {
  game.setRandom(srng(seed)); game.setG(null);
  for (let i = 0; i < steps; i++) if (game.L.botStep() === 'over') game.setG(null);
  return game.L.__takeGE();
}
const ALL = [...weeks(71, 700), ...weeks(72, 700)];
const BASE = ALL.filter((_, i) => i % 5 === 0);

/** Date du jour remplacée (même type que l'original : nombre ou texte) */
function setDay(h: GameState, m: number, d: number): void {
  const e = h.cal![h.ci!], y = new Date(e.d).getFullYear();
  e.d = typeof e.d === 'number' ? new Date(y, m, d, 12).getTime() : `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
/**
 * Variantes qui rendent possibles tous les dossiers : personnages amis ou fâchés (ou pas encore créés), billet cher,
 * stade loué, fin de contrat, remplaçants et joueurs malheureux, blessé de retour, jeunes de l'académie, séries,
 * dettes, coach fragile, derby, gros score, dernier jour du mercato, naming libre.
 */
function variant(g: GameState, i: number): GameState {
  const h: GameState = plain(g), hi = i % 2 === 1;
  delete (h as { saved?: number }).saved;
  if (i % 3 !== 0) {
    h.npc = h.npc || Object.fromEntries(['maire', 'ultra', 'agent', 'journ', 'rival', 'actio'].map(k => [k, { n: 'X ' + k, rel: 50, mem: [] }]));
    Object.values(h.npc).forEach((c, k) => { c.rel = hi ? 72 + k : (i % 4 === 0 ? 24 : 14) + k; if (k % 2) c.mem.unshift({ y: h.year, txt: 'Souvenir <b>', d: 5 }); });
  }
  delete h.subY; delete h.loyY; delete h.injY;
  h.price = Math.round(h.price * (hi ? 1.4 : 1));
  if (h.inf) h.inf.own = i % 4 === 0;
  h.proj = [];
  const t = top(h, 11);
  if (t[0]) t[0].ct = 1;
  if (t[1]) { t[1].inj = 1 + i % 2; t[1].it = 'entorse'; }
  h.med.doc = i % 3; h.med.kine = (i + 1) % 3;
  if (h.inf) { h.inf.lvl.pel = i % 3; h.inf.lvl.sec = (i + 1) % 3; }
  const ids = xiIds(h);
  h.sq.filter(p => !ids.has(p.id)).forEach((p, k) => { p.mor = k % 3 === 0 ? 20 : 35; p.age = Math.max(p.age, 21); if (k === 1) p.tl = 1; });
  h.acad.forEach(k => { k.age = 15 + (i % 3); });
  h.form5 = hi ? ['N', 'V', 'V', 'V'] : ['N', 'D', 'D', 'D'];
  if (i % 4 === 3) h.cash = -1e6 * 5;
  if (i % 4 === 2) Object.assign(h.coach, { ego: 60, conf: i % 8 === 2 ? 37 : 30 });
  const o = nextOpp(h);
  if (o && hi) h.rival = o.id;
  h.last = { us: 4 + i % 2, th: 0, k: 'V' } as never;
  h.week = 4 + (i * 7) % 27;
  if (i % 4 === 1) setDay(h, 7, 27); else if (i % 4 === 2) setDay(h, 0, 28); else if (i % 4 === 3) setDay(h, 1, 1);
  if (h.spons && i % 2) h.spons.c.naming = null;
  if (i % 5 === 4) h.div = 1;
  return h;
}
const SNAPS = BASE.map(variant);

/** Le dossier k, forcé, puis le choix i : poids, expéditeur, texte, choix, dénouement, négociations ouvertes, état */
function oldRun(k: string, i: number) {
  return (G: any) => {
    const D = L.E[k], w = D.w(G);
    if (!w) return [w];
    G.pending = [{ id: k, c: D.mk ? D.mk() : {} }];
    const ev = G.pending[0], info = [w, D.from, D.x(ev.c), D.ch(ev.c).map((c: any) => [c.l, c.h])];
    L.__negOn(); L.choose(Math.min(i, D.ch(ev.c).length - 1)); const negs = L.__negOff();
    delete G.saved; // la sauvegarde (absente dans Node) note l'heure
    return [info, ev.out, negs, plain(G)];
  };
}
function newRun(k: string, i: number) {
  return (G: GameState) => {
    const D = E[k], w = D.w(G);
    if (!w) return [w];
    G.pending = [{ id: k, c: D.mk ? D.mk(G) : {} }];
    const ev = G.pending[0], info = [w, D.from(G), D.x(G, ev.c), D.ch(G, ev.c).map(c => [c.l, c.h])];
    const negs: unknown[] = []; onNeg((a, b, c) => { negs.push([a, b, c]); });
    choose(G, Math.min(i, D.ch(G, ev.c).length - 1)); onNeg(() => {});
    return [info, ev.out, negs, plain(G)];
  };
}

describe('Dossiers du président : identiques à l’original', { timeout: 400_000 }, () => {
  it(`assez de semaines réelles (${ALL.length})`, () => expect(BASE.length).toBeGreaterThanOrEqual(20));

  it('tirage des dossiers de la semaine, sur des parties réelles et les variantes', () => {
    [...BASE, ...SNAPS].forEach((g, i) => {
      const [b, a] = same(g, 100 + i, () => L.genEvents(), G => genEvents(G));
      expect(b).toEqual(a);
    });
  });

  it('poids de chaque dossier, sur des parties réelles et les variantes', () => {
    [...BASE, ...SNAPS].forEach((g, i) => {
      const [b, a] = same(g, 200 + i, () => Object.keys(L.E).map(k => L.E[k].w(game.getG())), G => ORIG.map(k => E[k].w(G)), false);
      expect(b).toEqual(a);
    });
  });

  it('chaque dossier, chaque choix : texte, dénouement, négociations ouvertes, état de la partie', () => {
    const missing: string[] = [];
    ORIG.forEach((k, ki) => {
      // 6 variantes où le dossier est possible ; chaque choix y est joué avec une graine différente (paris gagnés et perdus)
      const ok = SNAPS.filter(g => E[k].w(g) > 0).slice(0, 6);
      if (!ok.length) missing.push(k);
      ok.forEach((g, si) => {
        for (let i = 0; i < 3; i++) {
          const [b, a] = same(g, 1000 * ki + 10 * si + i, oldRun(k, i), newRun(k, i), false);
          expect(b).toEqual(a);
        }
      });
    });
    // chaque dossier a été possible (poids > 0) dans au moins une variante
    expect(missing).toEqual([]);
  });

  it('derby, dispositif minimum avec une sécurité de niveau 1 : 100 graines', () => {
    const g = SNAPS.find(x => E.derby.w(x) > 0)!, h: GameState = plain(g);
    h.inf!.lvl.sec = 1;
    for (let s = 0; s < 100; s++) {
      const [b, a] = same(h, 7000 + s, oldRun('derby', 1), newRun('derby', 1), false);
      expect(b).toEqual(a);
    }
  });

  it('paris : chaque choix risqué rejoué avec 40 graines (gagné et perdu, seuils exacts)', () => {
    ORIG.forEach((k, ki) => {
      const g = SNAPS.find(x => E[k].w(x) > 0);
      if (!g) return;
      const h: GameState = plain(g);
      const c = E[k].mk ? (setRandom(srng(1)), E[k].mk!(h)) : {};
      setRandom(Math.random);
      E[k].ch(h, c).forEach((ch, i) => {
        if (!ch.h.startsWith('Pari') && k !== 'derby') return;
        for (let s = 0; s < 40; s++) {
          const [b, a] = same(g, 5000 + ki * 100 + i * 40 + s, oldRun(k, i), newRun(k, i), false);
          expect(b).toEqual(a);
        }
      });
    });
  });

  it('personnages, entraîneurs (création, limogeage, embauche), académie, prolongations, mercato ouvert', () => {
    SNAPS.forEach((g, i) => {
      const [b, a] = same(g, 3000 + i,
        G => {
          const r: unknown[] = [];
          if (i % 2) { delete G.npc; r.push(L.nm('maire'), L.memTxt('ultra')); } else L.npcInit();
          for (let k = 0; k < 66; k++) L.rel(['maire', 'ultra', 'agent', 'journ', 'rival', 'actio'][k % 6], k % 13 - 6, k % 7 ? 'Souvenir ' + k : undefined);
          r.push([0, 24, 25, 44, 45, 69, 70].map(L.relLbl), L.memTxt('agent'));
          r.push(L.win(), L.top(5).map((p: any) => p.id), [...L.xiIds()]);
          r.push(G.sq.map((p: any) => [L.demand(p, 'ME'), L.demand(p, 'FREE'), L.renewTerms(p)]));
          const cid = Object.keys(G.clubs)[i % 40]; r.push(G.sq.slice(0, 4).map((p: any) => L.demand(p, cid)));
          r.push(G.acad.map((k: any) => L.kidRange(k)));
          if (G.acad[0]) L.signKid(G.acad[0]);
          r.push(L.interim(), [0, 1, 2].map(d => L.genCoach(d)));
          if (i % 3 === 0) G.coach.st = 'Intérimaire';
          G.cands = [0, 1, 2].map(() => L.genCoach(G.div)); L.hire(i % 3); L.fire();
          L.act(); delete G.saved;
          return r;
        },
        G => {
          const r: unknown[] = [];
          if (i % 2) { delete G.npc; r.push(nm(G, 'maire'), memTxt(G, 'ultra')); } else npcInit(G);
          for (let k = 0; k < 66; k++) rel(G, ['maire', 'ultra', 'agent', 'journ', 'rival', 'actio'][k % 6], k % 13 - 6, k % 7 ? 'Souvenir ' + k : undefined);
          r.push([0, 24, 25, 44, 45, 69, 70].map(relLbl), memTxt(G, 'agent'));
          r.push(win(G), top(G, 5).map(p => p.id), [...xiIds(G)]);
          r.push(G.sq.map(p => [demand(G, p, 'ME'), demand(G, p, 'FREE'), renewTerms(p)]));
          const cid = Object.keys(G.clubs)[i % 40]; r.push(G.sq.slice(0, 4).map(p => demand(G, p, cid)));
          r.push(G.acad.map(kidRange));
          if (G.acad[0]) signKid(G, G.acad[0]);
          r.push(interim(G), [0, 1, 2].map(d => genCoach(d)));
          if (i % 3 === 0) G.coach.st = 'Intérimaire';
          G.cands = [0, 1, 2].map(() => genCoach(G.div)); hire(G, i % 3); fire(G);
          act(G);
          return r;
        });
      expect(b).toEqual(a);
    });
  });
});

describe('Dossiers du président : règles (sens)', { timeout: 120_000 }, () => {
  it('jamais deux fois le même dossier, au plus 2 par semaine, et seulement des dossiers possibles', () => {
    SNAPS.forEach((g, i) => {
      const h: GameState = plain(g); h.pending = [];
      const before = ORIG.filter(k => E[k].w(h) > 0);
      setRandom(srng(i)); genEvents(h); setRandom(Math.random);
      const ids = h.pending.map(e => e.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeLessThanOrEqual(2);
      ids.forEach(k => expect(before).toContain(k));
    });
  });
  it('après un choix : jauges entre 0 et 100, moral entre −5 et 5, billet à 5 € au moins, révocation si les actionnaires lâchent', () => {
    SNAPS.slice(0, 24).forEach((g, i) => {
      for (const k of ORIG) {
        if (!E[k].w(g)) continue;
        const h: GameState = plain(g);
        setRandom(srng(i));
        h.pending = [{ id: k, c: E[k].mk ? E[k].mk!(h) : {} }];
        if (i % 7 === 0) h.actio = 1;
        choose(h, i % 2);
        setRandom(Math.random);
        for (const v of [h.actio, h.supp, h.media, h.coach.conf]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
        expect(Math.abs(h.morale)).toBeLessThanOrEqual(5);
        expect(h.price).toBeGreaterThanOrEqual(5);
        h.sq.forEach(p => { expect(p.mor).toBeGreaterThanOrEqual(0); expect(p.mor).toBeLessThanOrEqual(100); });
        expect(h.over != null).toBe(h.actio <= 0);
        expect(typeof h.pending[0].out).toBe('string');
      }
    });
  });
  it('un entraîneur coûte plus cher en Ligue 1 qu’en Ligue 3 ; limoger un intérimaire ne coûte rien', () => {
    setRandom(srng(5));
    const s = (d: number) => Array.from({ length: 300 }, () => genCoach(d).sal).reduce((a, b) => a + b, 0);
    expect(s(2)).toBeGreaterThan(s(0) * 3);
    const h: GameState = plain(SNAPS[0]); h.coach = interim(h); const c0 = h.cash; fire(h);
    expect(h.cash).toBe(c0);
    setRandom(Math.random);
  });
  it('clampAll borne aussi le moral des joueurs', () => {
    const h: GameState = plain(SNAPS[0]); h.sq[0].mor = 140; h.sq[1].mor = -9; clampAll(h);
    expect([h.sq[0].mor, h.sq[1].mor]).toEqual([100, 0]);
  });
});
