import { describe, expect, it } from 'vitest';
import { random, setRandom, srng } from '../../src/util/random.ts';
import type { GameState, Player } from '../../src/types.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { clauseContrat, continuer } from '../../src/actions.ts';
import { clauses, clauseTxt, fixeK, negClub, negPlayer, rvRemise, startNeg, type Neg } from '../../src/world/negotiation.ts';
import { leverClauses, transferOut } from '../../src/world/transfers.ts';
import { E } from '../../src/events/dossiers.ts';
import { CH } from '../../src/data/economy.ts';
import { LVL } from '../../src/data/football.ts';

// Contrats détaillés (étape 5) : part variable payée en primes de match, clause de descente, prime de montée, clause
// libératoire, intéressement à la revente (à l'achat et à la vente). Sans clause, rien ne change (empreintes, banc).
const fresh = (seed = 5): GameState => { setRandom(srng(seed)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); g.tuto = 2; g.modal = null; g.pending = []; return g; };
const copy = <T,>(g: T): T => JSON.parse(JSON.stringify(g));
/** Négocie avec un joueur libre jusqu'à la signature (graines successives) ; renvoie la partie et le joueur signé */
const signe = (g0: GameState, opts: Partial<Neg>, f = 1.15) => {
  for (let s = 0; s < 300; s++) {
    const g = copy(g0), p0 = g.free.find(p => p.r >= LVL[g.div] - 4 && p.age < 30)!;
    setRandom(srng(s)); const neg = startNeg(g, 'FREE', p0.id)!;
    if (neg.stage !== 'player') continue;
    for (const [k, v] of Object.entries(opts)) clauseContrat(neg, k as any, v as any);
    const kf = fixeK(neg, p0), dem = neg.dem;
    negPlayer(g, neg, f);
    if (neg.msg === 'Signature !') return { g, p: g.sq.find(p => p.id === p0.id)!, kf, dem, neg };
  }
  throw new Error('aucune signature');
};
/** Joue jusqu'au bilan de fin de saison (actionnaires tenus satisfaits : une équipe affaiblie exprès ferait renvoyer le président) */
const saison = (g: GameState) => {
  for (let i = 0; i < 400; i++) {
    if (g.modal && ['season', 'n2', 'over'].includes(g.modal.k as string)) return;
    g.modal = null; g.pending = []; g.actio = 100;
    if (!continuer(g, null)) return;
  }
};

describe('Contrats détaillés', () => {
  it('salaire fixe demandé selon les clauses ; aucune clause : facteur 1 et pas de clause au contrat', () => {
    const g = fresh(), p = g.free[0], neg = { I: { s: 50 } } as Neg;
    expect(fixeK(neg, p)).toBe(1);
    expect(clauses(g, neg, p, 1e6)).toBeUndefined();
    expect(fixeK({ ...neg, pv: .2 }, p)).toBeCloseTo(.8);
    expect(fixeK({ ...neg, cd: true }, p)).toBeCloseTo(1.06);
    expect(fixeK({ ...neg, lib: true }, p)).toBeCloseTo(.92);
    expect(fixeK({ ...neg, pu: true }, { ...p, amb: 15 })).toBeCloseTo(.95);
    expect(fixeK({ ...neg, pu: true }, { ...p, amb: 6 })).toBeCloseTo(.98);
    const k = clauses(g, { ...neg, pv: .2, cd: true, pu: true, lib: true }, p, .8e6)!;
    expect(k.pm).toBe(Math.round(1e6 * .2 * 1.1 / 30 / 100) * 100);
    expect(k.cd).toBe(1); expect(k.pu).toBe(300e3); expect(k.cl).toBeGreaterThan(0);
    expect(clauseTxt(k)).toContain('clause de descente');
    expect(rvRemise({ rv: .2 } as Neg)).toBeCloseTo(.88);
  });
  it('signature avec part variable et clauses : fixe plus bas, clauses au contrat et au journal', () => {
    const g = fresh(), a = signe(g, {}), b = signe(g, { pv: .2, cd: true, lib: true });
    expect(a.p.k).toBeUndefined();
    expect(a.p.w).toBe(Math.round(a.dem * 1.15 / 1e3) * 1e3);
    expect(b.kf).toBeCloseTo(.8 * 1.06 * .92);
    expect(b.p.w).toBe(Math.round(b.dem * b.kf * 1.15 / 1e3) * 1e3);
    expect(b.p.k!.pm).toBeGreaterThan(0); expect(b.p.k!.cd).toBe(1); expect(b.p.k!.cl).toBeGreaterThan(0);
    expect(b.g.log[0]).toContain('clause libératoire');
  });
  it('l’action refuse les valeurs fausses et l’intéressement hors de la discussion avec le club', () => {
    const neg = { stage: 'player', cid: 'FREE' } as Neg;
    clauseContrat(neg, 'pv', .5); expect(neg.pv).toBeUndefined();
    clauseContrat(neg, 'pv', .1); expect(neg.pv).toBe(.1);
    clauseContrat(neg, 'pv', 0); expect('pv' in neg).toBe(false);
    clauseContrat(neg, 'rv', .2); expect(neg.rv).toBeUndefined();
    clauseContrat(neg, 'lib', true); expect(neg.lib).toBe(true);
    clauseContrat(neg, 'lib', false); expect('lib' in neg).toBe(false);
  });
  it('intéressement à l’achat : indemnité plus basse, reversé à la revente sur la plus-value', () => {
    const g = fresh();
    // un joueur d'un club IA de notre division
    const cid = g.L[g.div].find(x => x !== 'ME')!, p0 = [...g.clubs[cid].sq].sort((x, y) => x.r - y.r)[5];
    let ok: { g: GameState; p: Player; fee: number } | null = null;
    for (let s = 0; s < 300 && !ok; s++) {
      const x = copy(g); setRandom(srng(s)); const neg = startNeg(x, cid, p0.id)!;
      if (neg.stage !== 'club' || neg.nfs) continue;
      clauseContrat(neg, 'rv', .2);
      negClub(x, neg, 1);
      expect(neg.fee).toBe(Math.round(neg.ask * .88 / 1e4) * 1e4);
      negPlayer(x, neg, 1.15);
      if (neg.msg === 'Signature !') ok = { g: x, p: x.sq.find(p => p.id === p0.id)!, fee: neg.fee! };
    }
    expect(ok).not.toBeNull();
    const { g: x, p, fee } = ok!;
    expect(p.k!.rv).toEqual({ c: g.clubs[cid].n, pct: .2, px: fee });
    const buyer = x.clubs[x.L[x.div].find(y => y !== 'ME' && y !== cid)!], c0 = x.cash, vente = fee + 2e6;
    transferOut(x, p, vente, buyer);
    const du = Math.round(2e6 * .2 / 1e3) * 1e3;
    expect(x.cash).toBeCloseTo(c0 + Math.round(vente * .5) - vente * .05 - du);
    expect(x.log.some(l => l.includes('Intéressement à la revente'))).toBe(true);
    expect(p.k).toBeUndefined();
  });
  it('primes de match : payées (chargées) pour chaque joueur qui joue, inscrites dans la saison', () => {
    const g = fresh(); g.opt!.offres = false;
    const a = copy(g), b = copy(g);
    b.sq.forEach(p => { p.k = { pm: 5000 }; });
    for (let i = 0; i < 6; i++) for (const x of [a, b]) { setRandom(srng(100 + i)); x.modal = null; x.pending = []; continuer(x, null); }
    const prim = b.sea!.prim as number;
    expect(prim).toBeGreaterThan(0);
    expect(prim % Math.round(5000 * CH)).toBe(0);
    expect(a.sea!.prim).toBeUndefined();
    expect(a.cash - b.cash).toBeCloseTo(prim, -2);
  });
  it('clause de descente : salaire −30 % à la relégation ; prime de montée versée à la montée', { timeout: 60000 }, () => {
    const d = fresh(7); d.opt!.offres = false; d.opt!.ag = false; d.opt!.dl = false;
    d.sq.forEach(p => { p.r = 35; p.k = { cd: 1 }; });
    const w0 = Object.fromEntries(d.sq.map(p => [p.id, p.w]));
    saison(d);
    const kept = d.sq.filter(p => w0[p.id] != null && !p.k?.cd);
    expect(kept.length).toBeGreaterThan(0);
    kept.forEach(p => expect(p.w).toBeLessThanOrEqual(Math.round(w0[p.id] * .7 / 1e3) * 1e3 * 1.25 + 1e3));
    expect((d.modal!.lines as string[]).some(l => l.includes('Clauses de descente'))).toBe(true);

    const u = fresh(7); u.opt!.offres = false; u.opt!.ag = false; u.opt!.dl = false;
    u.sq.forEach(p => { p.r = 90; p.k = { pu: 10000 }; });
    saison(u);
    expect((u.modal!.lines as string[]).some(l => l.includes('Primes de montée prévues aux contrats'))).toBe(true);
    expect(u.sq.some(p => p.k?.pu)).toBe(false);
  });
  it('clause libératoire : un club qui peut la payer l’emmène ; sans clause, aucun tirage', () => {
    const g = fresh();
    setRandom(srng(3)); const r0 = random(); setRandom(srng(3)); leverClauses(g); expect(random()).toBe(r0);
    const p0 = [...g.sq].sort((x, y) => y.r - x.r)[0]; p0.k = { cl: 1e5 };
    let parti: GameState | null = null;
    for (let s = 0; s < 200 && !parti; s++) { const x = copy(g); setRandom(srng(s)); leverClauses(x); if (!x.sq.some(p => p.id === p0.id)) parti = x; }
    expect(parti).not.toBeNull();
    const x = parti!, b = Object.values(x.clubs).find(c => c.sq.some(p => p.id === p0.id))!;
    expect(b.div).toBeGreaterThanOrEqual(x.div);
    expect(x.log.some(l => l.includes('lève la clause libératoire'))).toBe(true);
  });
  it('vente avec intéressement (dossier « Offre de transfert ») : 10 % de moins, 20 % de la revente', () => {
    const g = fresh(), p = [...g.sq].sort((x, y) => y.r - x.r)[0], cid = g.L[g.div].find(x => x !== 'ME')!;
    const c = { id: p.id, offers: [{ b: cid, o: 2e6, max: 2.4e6 }], tour: 0 };
    const ch = E.offreIA.ch(g, c), i = ch.findIndex(o => o.l.includes('avec intéressement'));
    expect(ch[i].l).toContain('1,8');
    ch[i].f(g);
    expect(g.sellon!.find(s => s.id === p.id)!.pct).toBe(.2);
    expect(g.clubs[cid].sq.some(x => x.id === p.id)).toBe(true);
  });
});
