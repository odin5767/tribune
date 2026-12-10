// Mercato : fenêtre des clubs IA, recherche d'un joueur, acheteur, vente d'un de nos joueurs.
// Portage fidèle de core.js (aiWindow, findP, removeP, buyerFor, transferOut), même ordre de tirages au hasard.
import type { Club, GameState, Player, StyleKey } from '../types.ts';
import { DIV, EUC, LVL, STYLES } from '../data/football.ts';
import { pick, R, random, RI, shuffle } from '../util/random.ts';
import { money } from '../economy/finances.ts';
import { val, wageOf } from './players.ts';
import { bestXI, chooseForm, clubStr } from './lineup.ts';
import { leaveClub, log, setForm, setRec } from './ourclub.ts';

/**
 * Fenêtre de transferts des clubs IA (été et hiver), dans un ordre tiré au hasard. Pour chaque club :
 * au-delà de 28 joueurs, les plus faibles partent libres ; puis 0 à 2 recrues (2 de plus sous 20 joueurs),
 * chacune au poste le plus faible du onze : 70 essais dans le vivier (joueurs des autres clubs et libres),
 * meilleure note retenue si elle améliore le poste, a 31 ans au plus, et si le prix (valeur + 10 %)
 * et le salaire tiennent dans le budget (12 % et 5 %). Un club plus faible vend difficilement ses
 * bons joueurs ; un club ne descend pas sous 20 joueurs. Notre pourcentage à la revente est versé au passage.
 * Ensuite le club choisit son système et sa force est recalculée.
 */
export function aiWindow(g: GameState): void {
  const ids = Object.keys(g.clubs), pool: [Player, string][] = [];
  ids.forEach(id => g.clubs[id].sq.forEach(p => pool.push([p, id])));
  g.free.forEach(p => pool.push([p, 'FREE']));
  shuffle(ids).forEach(id => {
    const c = g.clubs[id];
    const surplus = c.sq.length - 28;
    if (surplus > 0) { c.sq.sort((a, b) => a.r - b.r); c.sq.splice(0, surplus).forEach(p => { p.ct = 1; g.free.push(p); }); }
    const n = RI(0, 2) + (c.sq.length < 20 ? 2 : 0);
    for (let k = 0; k < n; k++) {
      const L = bestXI(c.sq, c.f, false), weak = [...L].sort((a, b) => a.e - b.e)[0], need = weak.pos, min = weak.e + 1;
      let best: [Player, string, number] | null = null;
      for (let t = 0; t < 70; t++) {
        const [p, from] = pick(pool);
        if (!p || p.pos !== need || p.r < min || p.age > 31 || from === id || p.lo) continue;
        if (from !== 'FREE') {
          const fc = g.clubs[from];
          if (!fc || fc.div > c.div + 0 && random() < .2 || fc.sq.length <= 19) continue;
          if (fc.div > c.div && p.r > LVL[fc.div] + 4 && random() < .7) continue;
        }
        const fee = from === 'FREE' ? 0 : val(p) * 1.1;
        if (fee > c.bud * .12 || wageOf(p) > c.bud * .05) continue;
        if (!best || p.r > best[0].r) best = [p, from, fee];
      }
      if (best) {
        const [p, from, fee] = best;
        if (from === 'FREE') g.free = g.free.filter(x => x !== p);
        else { const fc = g.clubs[from]; fc.sq = fc.sq.filter(x => x !== p); fc.bud += fee; }
        c.bud -= fee; p.ct = RI(2, 4); p.w = Math.max(p.w, wageOf(p)); c.sq.push(p);
        {
          const so = (g.sellon || []).find(x => x.id === p.id);
          if (so && fee > 0) {
            const v = Math.round(fee * so.pct);
            g.cash += v;
            log(g, `Pourcentage à la revente : ${p.n} transféré à ${c.n}, tu touches ${money(v)}.`);
            g.sellon = g.sellon!.filter(x => x !== so);
          }
        }
        const pi = pool.findIndex(x => x[0] === p);
        if (pi >= 0) pool.splice(pi, 1);
        if (fee >= 1e6 * DIV[c.div].dm / 5 && random() < .5) g.news.unshift(`${p.n} signe à ${c.n} (${money(fee)})`);
      }
    }
    if (!c.sty) c.sty = pick(STYLES) as StyleKey;
    c.f = chooseForm(c.sq, c.tac, c.sty) || c.f;
    c.s = clubStr(c);
  });
  g.news.length = Math.min(g.news.length, 30);
  g.free = g.free.slice(-60);
}

/** Un joueur du mercato : club IA, étranger (ABR) ou libre (FREE) */
export function findP(g: GameState, cid: string, id: string): Player | null | undefined {
  if (cid === 'ABR') return g.abroad.find(p => p.id === id);
  if (cid === 'FREE') return g.free.find(p => p.id === id);
  const c = g.clubs[cid];
  return c ? c.sq.find(p => p.id === id) : null;
}

/** Retire un joueur de son club (ou des listes étranger / libres) et du mercato */
export function removeP(g: GameState, cid: string, p: Player): void {
  if (cid === 'ABR') g.abroad = g.abroad.filter(x => x !== p);
  else if (cid === 'FREE') g.free = g.free.filter(x => x !== p);
  else { const c = g.clubs[cid]; if (c) { c.sq = c.sq.filter(x => x !== p); c.s = clubStr(c); } }
  g.market = (g.market || []).filter(m => m.id !== p.id);
}

/** Un club IA (division minDiv ou plus) capable de payer le joueur et qui a de la place, tiré au hasard */
export function buyerFor(g: GameState, p: Player, minDiv: number): Club | null {
  const fee = val(p);
  const c = shuffle(Object.values(g.clubs).filter(c => c.div >= minDiv && c.bud * .15 >= fee * .9 && c.sq.length < 28));
  return c[0] || null;
}

/** Une offre d'un club IA pour un de nos joueurs : club, montant, prix maximum caché (au-delà, il ne suit pas) */
export interface Bid { b: string; o: number; max: number }

/**
 * Offres des clubs IA pour nos joueurs (étape 5, réglage g.opt.offres ; appelé à chaque date de mercato par advance).
 * Une offre à la fois, au plus une par date. Chance : 15 % + 4 % par point dont nos 3 meilleurs dépassent le niveau de notre
 * division (60 % au plus). Joueur visé parmi nos 6 meilleurs (32 ans au plus, pas prêtés, pas visés depuis 6 dates), d'autant
 * plus souvent qu'il dépasse ce niveau. Acheteurs : clubs de notre division ou au-dessus (pas notre rival), moins de 28 joueurs,
 * budget d'au moins 4 fois sa valeur, et le joueur serait titulaire chez eux (note ≥ leur niveau − 3). Offre : valeur × 1 à 1,3
 * (× 1,1 pour un club d'une division supérieure) ; prix maximum caché : offre × 1,1 à 1,5, et 30 % de leur budget au plus.
 * Une fois sur trois, un deuxième club surenchérit (+5 à 25 %). Le dossier « offreIA » arrive au Bureau.
 */
export function aiBids(g: GameState): void {
  if (g.pending.some(e => e.id === 'offreIA')) return;
  const bids = (g.bids ??= {}), ci = g.ci!, recent = (k: string) => bids[k] != null && ci >= bids[k] && ci - bids[k] < 6;
  for (const k of Object.keys(bids)) if (!recent(k)) delete bids[k];
  const lvl = LVL[g.div], cands = g.sq.filter(p => !p.lo && p.age <= 32 && !recent(p.id));
  if (!cands.length) return;
  const exc = cands.map(p => Math.max(0, p.r - lvl)).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
  if (random() >= Math.min(.6, .15 + exc * .04)) return;
  const top = [...cands].sort((a, b) => b.r - a.r).slice(0, 6), w = top.map(p => (Math.max(0, p.r - lvl) + 2) ** 2);
  let x = random() * w.reduce((a, b) => a + b, 0), p = top[top.length - 1];
  for (let i = 0; i < top.length; i++) { x -= w[i]; if (x <= 0) { p = top[i]; break; } }
  const v = val(p);
  const buyers = shuffle(Object.values(g.clubs).filter(c => c.div >= g.div && c.id !== g.rival && c.sq.length < 28 && c.bud * .25 >= v && p.r >= c.s - 3));
  if (!buyers.length) return;
  const mk = (c: Club, base: number): Bid => {
    const o = Math.round(base / 1e4) * 1e4;
    return { b: c.id, o, max: Math.max(o, Math.round(Math.min(c.bud * .3, o * R(1.1, 1.5)) / 1e4) * 1e4) };
  };
  const offers = [mk(buyers[0], v * R(1, 1.3) * (buyers[0].div > g.div ? 1.1 : 1))];
  if (buyers[1] && random() < 1 / 3) offers.push(mk(buyers[1], offers[0].o * R(1.05, 1.25)));
  bids[p.id] = ci;
  g.pending.push({ id: 'offreIA', c: { id: p.id, offers, tour: 0 } });
}

/**
 * Vente d'un de nos joueurs : 50 % payés tout de suite (moins 5 % de commission d'agent), 50 % la saison suivante ;
 * 15 % à la revente sur nos joueurs de 23 ans au plus ; record de vente ; à un club IA ou à l'étranger.
 */
export function transferOut(g: GameState, p: Player, fee: number, buyer: Club | null, pct?: number): void {
  if (pct && fee > 0 && buyer) (g.sellon = g.sellon || []).push({ id: p.id, n: p.n, pct: Math.max(pct, p.age <= 23 ? .15 : 0) });
  else if (p.age <= 23 && fee > 0 && buyer) (g.sellon = g.sellon || []).push({ id: p.id, n: p.n, pct: .15 });
  const rv = p.k?.rv, due = rv && fee > rv.px ? Math.round((fee - rv.px) * rv.pct / 1e3) * 1e3 : 0;
  leaveClub(g, p, 'transfert');
  setRec(g, 'tout', fee, `${p.n} pour ${money(fee)} (${g.year}-${g.year + 1})`);
  g.sq = g.sq.filter(x => x !== p);
  if (g.forced === p.id) g.forced = null;
  const now = Math.round(fee * .5), rest = fee - now;
  g.cash += now - fee * .05 - due;
  if (g.sea) g.sea.tout += fee;
  if (due) log(g, `Intéressement à la revente : ${money(due)} reversés à ${rv!.c} (${Math.round(rv!.pct * 100)} % de la plus-value).`);
  if (rest > 0) g.recv.push({ s: g.season + 1, amt: rest, lbl: `Solde ${p.n}` });
  const dest = buyer ? buyer.n : pick(EUC);
  if (buyer) { p.ct = RI(2, 4); buyer.sq.push(p); buyer.bud -= fee; buyer.s = clubStr(buyer); }
  log(g, `${p.n} vendu à ${dest} pour ${money(fee)} (50 % maintenant, 50 % la saison prochaine, 5 % de commission d’agent).`);
  g.news.unshift(`${p.n} quitte ${g.club.name} pour ${dest} (${money(fee)})`);
}

/**
 * Clauses libératoires de nos joueurs, à chaque date de mercato : un club qui peut la payer et où le joueur serait titulaire
 * (de notre division ou au-dessus, pas notre rival) la lève une fois sur dix ; le joueur part sans qu'on puisse s'y opposer.
 * Aucun tirage si aucun joueur n'a de clause.
 */
export function leverClauses(g: GameState): void {
  for (const p of g.sq.filter(x => x.k?.cl && !x.lo)) {
    const c = p.k!.cl!, buyers = Object.values(g.clubs).filter(b => b.div >= g.div && b.id !== g.rival && b.sq.length < 28 && b.bud * .35 >= c && p.r >= b.s - 3);
    if (!buyers.length || random() >= .1) continue;
    const b = pick(buyers);
    log(g, `${b.n} lève la clause libératoire de ${p.n} (${money(c)}) : il part, tu ne peux pas t’y opposer.`);
    transferOut(g, p, c, b);
    g.supp = Math.max(0, g.supp - 3);
    setForm(g);
  }
}

/** Salaire demandé par un joueur pour rejoindre le club cid (plus cher s'il descend de division ; prolongation chez nous : +15 %) */
export function demand(g: GameState, p: Player, cid: string): number {
  const cd = cid === 'ABR' || cid === 'FREE' ? g.div : (g.clubs[cid] ? g.clubs[cid].div : g.div), diff = cd - g.div;
  let w = Math.max(p.w * 1.1, wageOf(p)) * (diff > 0 ? 1 + .35 * diff : diff < 0 ? .95 : 1);
  if (cid === 'ME') w = Math.max(p.w * 1.15, wageOf(p) * 1.05);
  return Math.round(w / 1e3) * 1e3;
}
