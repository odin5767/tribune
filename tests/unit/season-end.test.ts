import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState, Player } from '../../src/types.ts';
import { ourRoll, seasonEnd } from '../../src/season/seasonEnd.ts';
import * as C from '../../src/world/ourclub.ts';
import { gameHarness } from './game.ts';

// Crochet : chaque appel de seasonEnd dans l'ancien jeu est précédé d'une photo de la partie
const HOOK = 'const __se=seasonEnd;var __ends=[];seasonEnd=function(){__ends.push(JSON.parse(JSON.stringify(G)));return __se()};'
  + 'function __takeEnds(){const e=__ends;__ends=[];return e}';
const { game, L, same } = gameHarness(['seasonEnd', 'ourRoll', 'esc', 'log', 'clubName', 'own', 'genKid', 'acadCap',
  'celebrate', 'leaveClub', 'setRec', '__takeEnds'], HOOK);

function ends(seed: number, steps: number): GameState[] {
  game.setRandom(srng(seed)); game.setG(null);
  for (let i = 0; i < steps; i++) if (game.L.botStep() === 'over') game.setG(null);
  return game.L.__takeEnds();
}
const BASE = [...ends(31, 800), ...ends(32, 800)];

/** Notre club change de place avec un club de la division d (listes, classement, division du club échangé) */
function moveMe(h: GameState, d: number): void {
  const cur = h.L.findIndex(l => l.includes('ME'));
  if (cur === d) return;
  const x = h.L[d][3];
  h.L[cur][h.L[cur].indexOf('ME')] = x; h.L[d][3] = 'ME';
  const tab = h.tab!, me = tab[cur].ME, rx = tab[d][x];
  delete tab[cur].ME; delete tab[d][x]; tab[cur][x] = rx; tab[d].ME = me;
  h.clubs[x].div = cur as GameState['div'];
  for (const k of ['up', 'down'] as const) for (const dv of Object.keys(h.mv![k])) h.mv![k][+dv] = (h.mv![k][+dv] || []).map(id => (id === 'ME' ? x : id === x ? 'ME' : id));
  h.div = d as GameState['div'];
}
/**
 * Le bot passif finit presque toujours relégable en Ligue 3 : chaque photo est déclinée en 8 situations
 * (division, objectif, montée ou descente, titre, actionnaires à bout, trésorerie, Europe).
 */
function variants(g: GameState, k: number): GameState[] {
  return [0, 1, 2, 3, 4, 5, 6, 7].map(j => {
    const h: GameState = plain(g);
    moveMe(h, (j + k) % 3);
    h.obj = (j >> 1) % 3;
    const mv = h.mv!, d = h.div;
    mv.up[d] = (mv.up[d] || []).filter(x => x !== 'ME'); mv.down[d] = (mv.down[d] || []).filter(x => x !== 'ME');
    if (j % 4 === 1) mv.down[d].push('ME');
    if (j % 4 === 2 && d < 2) mv.up[d].push('ME');
    if (j % 5 === 0) h.tab![d].ME.pts = 999;
    if (j % 7 === 6) h.actio = 3;
    if (j % 3 === 2) { h.cash = -40e6; h.sq.forEach(p => { p.w *= 6; }); } // trou et salaires énormes : DNCG
    if (j % 2) h.euNext = 'LE';
    return h;
  });
}
const SNAPS = BASE.flatMap(variants);

describe('Fin de saison : identique à l’original', { timeout: 120_000 }, () => {
  it(`assez de fins de saison réelles (${BASE.length}) déclinées en ${SNAPS.length} situations`, () => {
    expect(BASE.length).toBeGreaterThanOrEqual(8);
  });

  it('seasonEnd : bilan, objectif, trophées, montée, descente, National 2, DNCG, renvoi', () => {
    const seen = new Set<string>();
    SNAPS.forEach((g, i) => {
      const [b, a] = same(g, 500 + i, () => L.seasonEnd(), G => seasonEnd(G));
      expect(b).toEqual(a);
      const h = (b as [unknown, GameState])[1], txt = h.modal!.lines!.join(' ');
      seen.add(h.modal!.k);
      for (const w of ['CHAMPION DE FRANCE', 'MONTÉE', 'Repêché', 'Relégation en National 2', 'Relégation en Ligue', 'Qualifié pour', 'rétrogradation administrative', 'encadrement', 'Objectif atteint', 'Objectif manqué', 'Droits TV'])
        if (txt.includes(w)) seen.add(w);
    });
    expect([...seen].sort()).toEqual(['CHAMPION DE FRANCE', 'Droits TV', 'MONTÉE', 'Objectif atteint', 'Objectif manqué', 'Qualifié pour',
      'Relégation en Ligue', 'Relégation en National 2', 'Repêché', 'encadrement', 'n2', 'over', 'rétrogradation administrative', 'season'].sort());
  });

  it('repêchage : tirages juste autour de 30 % (le premier tirage de seasonEnd)', () => {
    const g = SNAPS.find(x => x.div === 0 && x.mv!.down[0].includes('ME') && x.actio > 30)!;
    const seeds: number[] = [];
    for (let s = 1; seeds.length < 6; s++) { const v = srng(s)(); if (v > .29 && v < .31) seeds.push(s); }
    for (const s of seeds) {
      const [b, a] = same(g, s, () => L.seasonEnd(), G => seasonEnd(G));
      expect(b).toEqual(a);
    }
  });

  it('ourRoll : effectif, prêts, académie, dette', () => {
    BASE.forEach((g, i) => {
      const h: GameState = plain(g);
      // quelques cas rares : un joueur de 35 ans, un jeune de l'académie en fin de contrat, un prêté chez un autre club
      h.sq[0].age = 34; h.sq[1].ct = 1; h.sq[1].aca = 1; h.sq[1].age = 20;
      const c = Object.values(h.clubs)[i % 5]; if (c.sq[0]) c.sq[0].lo = 'ME';
      h.debt = 1e6 * i;
      const [b, a] = same(h, 600 + i, () => { const l: string[] = []; L.ourRoll(l, 'Ligue 3'); return l; },
        G => { const l: string[] = []; ourRoll(G, l, 'Ligue 3'); return l; });
      expect(b).toEqual(a);
    });
  });

  it('vie du club : journal, nouveaux joueurs, enfants, départs, records, trophées', () => {
    BASE.forEach((g, i) => {
      const [b, a] = same(g, 700 + i,
        G => { const p = G.sq[i % G.sq.length]; p.tm = [0, 10, 80][i % 3]; p.tg = [0, 30, 5][i % 3]; // chaque seuil du panthéon seul
          L.log('Essai <b>'); L.own({ ...p, h: undefined, fit: undefined }); L.celebrate('Coupe', 'cup', 'Bravo');
          L.leaveClub(p, 'transfert'); L.setRec('best', i, 'x'); L.setRec('best', i - 1, 'y');
          return [L.genKid(10), L.genKid(14), L.acadCap(), L.clubName('ME'), L.clubName(G.L[0][1]), L.clubName('inconnu'), L.esc(`<a href="x">'&'</a>`)]; },
        G => { const p = G.sq[i % G.sq.length]; p.tm = [0, 10, 80][i % 3]; p.tg = [0, 30, 5][i % 3]; // chaque seuil du panthéon seul
          C.log(G, 'Essai <b>'); C.own(G, { ...p, h: undefined, fit: undefined }); C.celebrate(G, 'Coupe', 'cup', 'Bravo');
          C.leaveClub(G, p, 'transfert'); C.setRec(G, 'best', i, 'x'); C.setRec(G, 'best', i - 1, 'y');
          return [C.genKid(G, 10), C.genKid(G, 14), C.acadCap(G), C.clubName(G, 'ME'), C.clubName(G, G.L[0][1]), C.clubName(G, 'inconnu'), C.esc(`<a href="x">'&'</a>`)]; });
      expect(b).toEqual(a);
    });
  });
});

describe('Fin de saison : règles (sens)', { timeout: 60_000 }, () => {
  const run = (g: GameState, seed = 1) => { const h: GameState = plain(g); setRandom(srng(seed)); seasonEnd(h); setRandom(Math.random); return h; };
  it('une saison qui continue : saison suivante, historique et bilan financier archivés', () => {
    for (const g of SNAPS) {
      const h = run(g);
      if (h.modal!.k !== 'season') continue;
      expect(h.season).toBe(g.season + 1);
      expect(h.hist).toHaveLength(g.hist.length + 1);
      expect(h.fin.length).toBe(g.fin.length + (g.sea ? 1 : 0));
      expect(h.pendingSeason).toBe(true);
    }
  });
  it('champion de Ligue 1 : un titre de plus et la Ligue des champions', () => {
    const g = SNAPS.find(x => x.div === 2 && x.tab![2].ME.pts === 999 && x.actio > 10)!;
    const h = run(g);
    expect(h.titles).toBe(g.titles + 1);
    expect(h.euNext).toBe('LDC');
    expect(h.troph!.map(t => t.t)).toContain('Champion de France');
  });
  it('les joueurs de 35 ans prennent leur retraite, l’académie ne dépasse pas sa capacité', () => {
    for (const g of BASE) {
      const h: GameState = plain(g); h.sq[0].age = 34; const id = h.sq[0].id;
      setRandom(srng(2)); ourRoll(h, [], 'Ligue 3'); setRandom(Math.random);
      expect(h.sq.some(p => p.id === id)).toBe(false);
      expect(h.acad.length).toBeLessThanOrEqual(C.acadCap(h));
      expect(h.acad.every(k => k.age <= 16)).toBe(true);
      expect(h.sq.every((p: Player) => p.g === 0 && p.mj === 0 && p.fit === 100)).toBe(true);
    }
  });
  it('dette : +10,25 % par an (5 % appliqués deux fois, comme dans l’original — voir seasonEnd.ts)', () => {
    const h: GameState = plain(BASE[0]); h.debt = 1e6;
    setRandom(srng(2)); ourRoll(h, [], 'Ligue 3'); setRandom(Math.random);
    expect(h.debt).toBe(1102500);
  });
  it('relégation de Ligue 3 : National 2 ou repêchage (environ 3 fois sur 10)', { timeout: 60_000 }, () => {
    const g = SNAPS.find(x => x.div === 0 && x.mv!.down[0].includes('ME') && x.actio > 30)!;
    let saved = 0;
    for (let s = 1; s <= 150; s++) { const h = run(g, s); if (h.L[0].includes('ME')) saved++; else expect(h.modal!.k === 'n2' || h.modal!.k === 'over').toBe(true); }
    expect(saved / 150).toBeGreaterThan(.18); expect(saved / 150).toBeLessThan(.42);
  });
});
