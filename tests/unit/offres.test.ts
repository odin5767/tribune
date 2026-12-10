import { describe, expect, it } from 'vitest';
import { cl, setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { aiBids, type Bid } from '../../src/world/transfers.ts';
import { E } from '../../src/events/dossiers.ts';
import { continuer } from '../../src/actions.ts';
import { win } from '../../src/world/ourclub.ts';
import { val } from '../../src/world/players.ts';
import { LVL } from '../../src/data/football.ts';

// Offres des clubs IA pour nos joueurs (étape 5, réglage g.opt.offres) : qui fait une offre, pour qui, combien ; surenchère ;
// le dossier « Offre de transfert » (vendre, demander plus, refuser). Sans le réglage, rien ne change (empreintes du banc).
const fresh = (seed = 5): GameState => { setRandom(srng(seed)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); g.tuto = 2; g.modal = null; g.pending = []; return g; };
const copy = <T,>(g: T): T => JSON.parse(JSON.stringify(g));
/** Une partie au mercato d'été, avec un joueur bien au-dessus du niveau de la division */
const star = (seed = 5) => { const g = fresh(seed); const p = [...g.sq].sort((a, b) => b.r - a.r)[0]; p.r = LVL[g.div] + 14; p.age = 24; return { g, p }; };
/** Tire des offres avec des graines successives jusqu'à en obtenir n */
const offers = (g0: GameState, n: number) => {
  const out: { g: GameState; c: any }[] = [];
  for (let s = 0; out.length < n && s < 2000; s++) {
    const g = copy(g0); setRandom(srng(s)); aiBids(g);
    const ev = g.pending.find(e => e.id === 'offreIA'); if (ev) out.push({ g, c: ev.c });
  }
  return out;
};

describe('Offres des clubs IA', () => {
  it('le réglage est actif dans le jeu (completer), pas dans newGame (banc et tests d’équivalence)', () => {
    setRandom(srng(5)); const g = newGame({ ...DEFAULT_SETUP }, null);
    expect(g.opt!.offres).toBeUndefined();
    expect(completer(g).opt!.offres).toBe(true);
    const off = copy(g); off.opt!.offres = false; expect(completer(off).opt!.offres).toBe(false);
  });
  it('sans le réglage, aucune offre ; avec, des offres pendant le mercato seulement', { timeout: 60000 }, () => {
    for (const on of [false, true]) {
      const g = fresh(); g.opt!.offres = on; let n = 0, hors = 0;
      for (let i = 0; i < 60 && !g.over; i++) {
        g.pending = []; g.modal = null;
        if (!continuer(g, null)) break;
        const k = g.pending.filter(e => e.id === 'offreIA').length; n += k; if (k && !win(g)) hors++;
      }
      if (on) { expect(n).toBeGreaterThan(0); expect(hors).toBe(0); } else expect(n).toBe(0);
    }
  });
  it('acheteurs plausibles : notre division ou au-dessus, pas le rival, budget, le joueur serait titulaire ; prix maximum ≥ offre', { timeout: 60000 }, () => {
    const { g } = star(), lst = offers(g, 120);
    expect(lst.length).toBe(120);
    let surench = 0;
    for (const { g: x, c } of lst) {
      const p = x.sq.find(q => q.id === c.id)!, of = c.offers as Bid[];
      for (const o of of) {
        const b = x.clubs[o.b];
        expect(b.div).toBeGreaterThanOrEqual(x.div); expect(o.b).not.toBe(x.rival);
        expect(b.bud * .25).toBeGreaterThanOrEqual(val(p)); expect(p.r).toBeGreaterThanOrEqual(b.s - 3);
        expect(o.max).toBeGreaterThanOrEqual(o.o); expect(o.max).toBeLessThanOrEqual(Math.max(o.o, b.bud * .3 + 1e4));
      }
      expect(of[0].o).toBeGreaterThanOrEqual(Math.round(val(p) / 1e4) * 1e4 - 1e4);
      if (of.length === 2) { surench++; expect(of[1].o).toBeGreaterThan(of[0].o); expect(of[1].b).not.toBe(of[0].b); }
    }
    expect(surench).toBeGreaterThan(20); expect(surench).toBeLessThan(70); // une fois sur trois environ
    // le joueur bien au-dessus du niveau de la division attire la plupart des offres
    const ids = lst.map(x => x.c.id), top = [...g.sq].sort((a, b) => b.r - a.r)[0].id;
    expect(ids.filter(i => i === top).length).toBeGreaterThan(60);
  });
  it('une offre à la fois ; un joueur visé ne l’est plus pendant 6 dates', { timeout: 60000 }, () => {
    const { g } = star(), [{ g: x, c }] = offers(g, 1);
    const n = x.pending.length; for (let s = 0; s < 50; s++) { setRandom(srng(s)); aiBids(x); } expect(x.pending.length).toBe(n);
    x.pending = [];
    const vis = new Set<string>(); for (let s = 0; s < 300; s++) { const y = copy(x); setRandom(srng(s)); aiBids(y); y.pending.forEach(e => vis.add(e.c.id)); }
    expect(vis.has(c.id)).toBe(false);
    x.ci! += 6; const vis2 = new Set<string>(); for (let s = 0; s < 300; s++) { const y = copy(x); setRandom(srng(s)); aiBids(y); y.pending.forEach(e => vis2.add(e.c.id)); }
    expect(vis2.has(c.id)).toBe(true);
  });

  // Le dossier : réponse au choix i sur une copie
  const answer = (x0: GameState, c: any, i0: number | string) => { const x = copy(x0); x.pending = [{ id: 'offreIA', c: copy(c) }]; const ch = E.offreIA.ch(x, x.pending[0].c), i = typeof i0 === 'number' ? i0 : ch.findIndex(o => o.l.startsWith(i0)); return { x, label: ch[i].l, out: ch[i].f(x.pending[0].c) as string, n: ch.length }; };
  it('vendre : le joueur rejoint l’acheteur, 50 % payés tout de suite (moins 5 % de commission)', () => {
    const { g } = star(), [{ g: x, c }] = offers(g, 1), o = c.offers[0] as Bid;
    const { x: y, label } = answer(x, c, 0);
    expect(label).toContain('Vendre à');
    expect(y.sq.some(p => p.id === c.id)).toBe(false);
    expect(y.clubs[o.b].sq.some(p => p.id === c.id)).toBe(true);
    expect(y.cash).toBeCloseTo(x.cash + o.o * .5 - o.o * .05, 0);
  });
  it('demander plus : accepté sous le prix maximum, sinon dernière offre (à leur maximum) ou retrait', () => {
    const { g } = star(), [{ g: x, c }] = offers(g, 1);
    const one = (max: number) => { const cc = copy(c); cc.offers = [{ ...cc.offers[0], o: 1e6, max }]; return cc; };
    const ask = (cc: any) => answer(x, cc, 'Demander plus');
    const a = ask(one(1.3e6)); // +20 % = 1,2 M€ ≤ maximum : vendu à 1,2 M€
    expect(a.x.sq.some(p => p.id === c.id)).toBe(false); expect(a.out).toContain('1,2');
    const b = ask(one(1.1e6)); // maximum entre l'offre et +20 % : dernière offre à 1,1 M€, sans « demander plus »
    expect(b.x.sq.some(p => p.id === c.id)).toBe(true);
    const last = b.x.pending.find(e => e.c.tour === 1)!;
    expect(last.c.offers).toEqual([{ ...one(1.1e6).offers[0], o: 1.1e6 }]);
    expect(E.offreIA.ch(b.x, last.c).map(o => o.l)).not.toContain('Demander plus (+20 %)');
    const r = ask(one(1e6)); // aucune marge : retrait
    expect(r.x.sq.some(p => p.id === c.id)).toBe(true); expect(r.x.pending.length).toBe(1); expect(r.out).toContain('se retire');
  });
  it('refuser : le joueur fait la tête si l’acheteur est d’une division supérieure, pas sinon', () => {
    const { g } = star(), lst = offers(g, 80);
    const up = lst.find(({ g: x, c }) => c.offers.length === 1 && x.clubs[c.offers[0].b].div > x.div)!;
    const same = lst.find(({ g: x, c }) => c.offers.length === 1 && x.clubs[c.offers[0].b].div === x.div)!;
    for (const [z, d] of [[up, -15], [same, 0]] as const) {
      const p0 = z.g.sq.find(p => p.id === z.c.id)!, { x, label } = answer(z.g, z.c, 'Refuser');
      expect(label).toBe('Refuser');
      expect(x.sq.find(p => p.id === z.c.id)!.mor).toBe(cl(p0.mor! + d));
    }
  });
  it('le texte du dossier : acheteurs, montants, surenchère ; joueur parti : dossier sans objet', () => {
    const { g } = star(), lst = offers(g, 60), two = lst.find(x => x.c.offers.length === 2)!;
    const t = E.offreIA.x(two.g, two.c);
    expect(t).toContain('Surenchère'); expect(t).toContain('Valeur estimée');
    const gone = copy(two.g); gone.sq = gone.sq.filter(p => p.id !== two.c.id);
    expect(E.offreIA.ch(gone, two.c).map(o => o.l)).toEqual(['Classer le dossier']);
  });
});
