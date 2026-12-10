// Mercato de notre club : intérêt du joueur, prix plancher caché du vendeur, négociation avec le club puis le joueur,
// prolongations, prêts. Portage fidèle de season.js (playTime, myRank, interest, intLbl, floorFee, askFee, startNeg,
// negClub, negPlayer, loanOut, loanedOut), même ordre de tirages au hasard.
// L'original garde la négociation en cours dans une variable globale (neg) : ici, startNeg la renvoie.
import type { Club, Contrat, GameState, Player, Role } from '../types.ts';
import { DIV, LVL } from '../data/football.ts';
import { cl, hsh, pick, random, shuffle, srng } from '../util/random.ts';
import { money, wageBill } from '../economy/finances.ts';
import { sq2 } from '../economy/stadium.ts';
import { fit, rl, val } from './players.ts';
import { bestXI } from './lineup.ts';
import { curD, log, own, S, setForm, setRec, xi, xiIds } from './ourclub.ts';
import { demand, findP, removeP } from './transfers.ts';
import { table } from '../season/standings.ts';

/** Temps de jeu promis : titulaire, rotation ou remplaçant, au poste où il dépasserait le plus le titulaire actuel */
export interface PlayTime { k: 'tit' | 'rot' | 'rem'; sl: Role | null; who?: Player | null }
export function playTime(g: GameState, p: Player): PlayTime {
  const L = xi(g);
  let best: { d: number; sl: Role; who: Player | null } | null = null;
  L.forEach(x => {
    const f = fit(p, x.sl);
    if (f < .85 || x.p === p) return;
    const mine = p.r - (1 - f) * 35, theirs = x.p ? x.p.r - x.off : 0, d = mine - theirs;
    if (!best || d > best.d) best = { d, sl: x.sl, who: x.p };
  });
  const b = best as { d: number; sl: Role; who: Player | null } | null;
  if (!b) return { k: 'rem', sl: null };
  return { k: b.d >= 1 ? 'tit' : b.d >= -4 ? 'rot' : 'rem', sl: b.sl, who: b.who };
}

/** Notre rang en championnat (0 avant la première journée) */
export function myRank(g: GameState): number {
  try {
    if (!g.tab || !g.tab[g.div]) return 0;
    const T = table(g, g.div);
    if (!T.length || T.every(t => !t.P)) return 0;
    return T.findIndex(t => t.id === 'ME') + 1;
  } catch { return 0; }
}

/** Intérêt du joueur (0-100) pour notre club, avec ses raisons (+, −, =) */
export interface Interest { s: number; why: [string, string][]; pt: PlayTime }
/**
 * Intérêt de p pour nous (cid = son club ; « ME » : pour prolonger) : division, temps de jeu, rival, âge,
 * niveau trop haut pour la division, classement, Europe, médias, humeur du coach, DNCG.
 * Le hasard est propre au joueur et à la saison : l'intérêt ne change pas si on revient le voir.
 */
export function interest(g: GameState, p: Player, cid: string, garder = true): Interest {
  const rg = srng(hsh(String(p.id) + '|' + g.season + '|' + (cid === 'ME' ? 'me' : 'in'))), why: [string, string][] = [];
  let s = 55 + (rg() - .5) * 16;
  // Ambition du joueur : tirée (de son identifiant et de la saison) la première fois, gardée par la négociation.
  // Un simple affichage (garder = false) la calcule sans l'écrire : afficher le mercato ne doit pas changer la partie.
  const amb = p.amb ?? Math.round(4 + rg() * 14);
  if (garder && p.amb == null) p.amb = amb;
  const lvl = LVL[g.div], gap = p.r - lvl, pt = playTime(g, p), rk = myRank(g);
  if (cid === 'ME') {
    s = 52 + (p.mor! - 60) * .5;
    if (xiIds(g).has(p.id)) { s += 8; why.push(['+', 'Titulaire chez nous']); } else { s -= 12; why.push(['-', 'Ne joue pas assez']); }
    if (p.mor! < 40) why.push(['-', 'Moral au plus bas']); else if (p.mor! > 75) why.push(['+', 'Se sent bien au club']);
  } else {
    const cd = cid === 'FREE' ? null : cid === 'ABR' ? g.div : (g.clubs[cid] ? g.clubs[cid].div : g.div);
    if (cd != null) {
      const d = g.div - cd;
      if (d > 0) { s += 10 * d; why.push(['+', `Monter d’une division`]); }
      else if (d < 0) { s += d * (16 + amb); why.push(['-', `Descendre en ${DIV[g.div].n}`]); }
    }
    if (pt.k === 'tit') { s += p.age < 24 ? 12 : 8; why.push(['+', `Serait titulaire (${pt.sl})`]); }
    else if (pt.k === 'rot') { why.push(['=', `Concurrence au poste ${pt.sl}`]); }
    else { s -= p.age < 21 ? 5 : 14; why.push(['-', 'Pas sûr de jouer']); }
    if (cid === 'FREE') { s += 6; why.push(['+', 'Sans club, il cherche un projet']); }
    else if (g.clubs[cid]) { const c = g.clubs[cid]; if (!bestXI(c.sq, c.f!, false).some(x => x.p === p)) { s += 10; why.push(['+', 'Remplaçant dans son club']); } }
    if (cid === g.rival) { s -= 25; why.push(['-', 'Joue chez le rival : passer chez vous serait une trahison']); }
    if (p.age >= 31) { s += 6; why.push(['+', 'Cherche un dernier contrat']); }
  }
  if (gap > 6) { const k = (gap - 6) * (1.4 + amb / 10); s -= k; if (k > 3) why.push(['-', `Se sent au-dessus de la ${DIV[g.div].n}`]); }
  if (rk && rk <= 3) { s += 6; why.push(['+', 'Club en haut du classement']); } else if (rk >= 16) { s -= 7; why.push(['-', 'Club en danger au classement']); }
  if (g.eu) { s += 8; why.push(['+', 'Coupe d’Europe']); }
  s += (g.media - 50) / 6 + (g.coach.hum - 50) / 12;
  if (g.media >= 70) why.push(['+', 'Club médiatisé']);
  if (g.media < 35) why.push(['-', 'Club peu exposé']);
  if (g.dncg && cid !== 'ME') { s -= 5; why.push(['-', 'Club sous surveillance de la DNCG']); }
  return { s: Math.round(cl(s, 0, 100)), why, pt };
}

/** Libellé et couleur de l'intérêt */
export const intLbl = (s: number): [string, string] =>
  s >= 70 ? ['Très intéressé', 'ok'] : s >= 55 ? ['Intéressé', 'ok'] : s >= 40 ? ['Hésitant', ''] : s >= 25 ? ['Réticent', 'ko'] : ['Pas intéressé', 'ko'];

/**
 * Prix plancher caché du club vendeur : selon le contrat restant, joueur clé, division, rival, budget serré, âge,
 * mercato d'hiver (+15 %), et ±8 % propres au joueur et à la saison.
 */
export function floorFee(g: GameState, p: Player, cid: string): number {
  if (cid === 'FREE') return 0;
  const rg = srng(hsh(String(p.id) + '|fee|' + g.season));
  let f = p.ct >= 3 ? 1.15 : p.ct === 2 ? 1 : .7;
  if (cid === 'ABR') f *= 1.1;
  else {
    const c = g.clubs[cid];
    if (c) {
      const t3 = [...c.sq].sort((a, b) => b.r - a.r).slice(0, 3);
      if (t3.includes(p)) f *= 1.3;
      if (c.div > g.div) f *= 1.12;
      if (cid === g.rival) f *= 1.5;
      const bd = DIV[c.div].bud;
      if (c.bud < bd[0] * 1.1) f *= .88;
    }
  }
  if (p.age >= 31) f *= .85;
  if (new Date(curD(g)).getMonth() <= 1) f *= 1.15;
  f *= .92 + rg() * .16;
  return Math.round(val(p) * f / 1e4) * 1e4;
}
/** Prix affiché : plancher + 15 % */
export const askFee = (g: GameState, p: Player, cid: string): number => Math.round(floorFee(g, p, cid) * 1.15 / 1e4) * 1e4;

/** Négociation en cours (cid : club du joueur, « ME » prolongation, « FREE » libre, « ABR » étranger) */
export interface Neg {
  cid: string; id: string;
  /** Remise sur l'indemnité (recruteur, agent ami) */
  disc: number;
  stage: 'club' | 'player' | 'done';
  tries: number; ptries: number;
  /** Durée du contrat proposé */
  yrs: number;
  /** Indemnité payée en plusieurs fois (40 % maintenant) */
  inst: boolean;
  msg: string;
  I: Interest;
  floor: number; ask: number;
  /** Salaire demandé, salaire minimum réellement accepté */
  dem: number; res: number;
  /** Non transférable */ nfs?: number;
  /** Club concurrent sur le coup */ rival?: string;
  /** Indemnité convenue avec le club */ fee?: number;
  // ---- Clauses facultatives (absentes : contrat comme avant) ----
  /** Intéressement à la revente cédé au club vendeur (part de la plus-value) : indemnité plus basse */ rv?: number;
  /** Part variable du salaire (0,1 ou 0,2), payée en primes par match joué */ pv?: number;
  /** Clause de descente, prime de montée, clause libératoire */ cd?: boolean; pu?: boolean; lib?: boolean;
}

/** Baisse de l'indemnité contre un intéressement à la revente (20 % de la plus-value : −12 %) */
export const rvRemise = (neg: Neg): number => 1 - (neg.rv || 0) * .6;
/** Salaire fixe demandé selon les clauses : part variable en moins, clause de descente +6 %, prime de montée −2 à −5 %,
 * clause libératoire −8 % */
export function fixeK(neg: Neg, p: Player): number {
  let k = 1 - (neg.pv || 0);
  if (neg.cd) k *= 1.06;
  if (neg.pu) k *= (p.amb ?? 10) >= 12 ? .95 : .98;
  if (neg.lib) k *= .92;
  return k;
}
/** Clauses du contrat pour un salaire fixe w (montants) ; undefined si aucune */
export function clauses(g: GameState, neg: Neg, p: Player, w: number): Contrat | undefined {
  const k: Contrat = {}, w0 = w / (1 - (neg.pv || 0));
  if (neg.pv) k.pm = Math.round(w0 * neg.pv * 1.1 / 30 / 100) * 100;
  if (neg.cd) k.cd = 1;
  if (neg.pu && g.div < 2) k.pu = Math.round(w0 * .3 / 1e3) * 1e3;
  if (neg.lib) k.cl = Math.round(Math.max(val(p) * 1.8, (neg.fee || 0) * 1.5) / 1e5) * 1e5;
  return Object.keys(k).length ? k : undefined;
}
/** Le joueur rechigne aux clauses qui le privent de sécurité (part variable, clause de descente), sauf s'il tient beaucoup à venir */
const clauseFrein = (neg: Neg): number => neg.I.s >= 60 ? 0 : (neg.pv || 0) * .6 + (neg.cd ? .06 : 0);

/** Ouvre une négociation (undefined si le joueur n'existe plus ; l'original garde alors la négociation précédente) */
export function startNeg(g: GameState, cid: string, id: string, disc?: number): Neg | undefined {
  const p = cid === 'ME' ? S(g, id) : findP(g, cid, id);
  if (!p) return;
  const I = interest(g, p, cid), rg = srng(hsh(String(p.id) + '|neg|' + g.season));
  const neg = {
    cid, id, disc: disc || 1, stage: cid === 'ME' || cid === 'FREE' ? 'player' : 'club', tries: 0, ptries: 0,
    yrs: cid === 'ME' ? 3 : Math.min(4, Math.max(2, p.age < 26 ? 4 : p.age > 30 ? 2 : 3)), inst: true, msg: '', I,
  } as Neg;
  const fl = floorFee(g, p, cid);
  neg.floor = Math.round(fl * neg.disc / 1e4) * 1e4;
  neg.ask = Math.round(fl * (1.08 + rg() * .17) * neg.disc / 1e4) * 1e4;
  neg.dem = Math.round(demand(g, p, cid) * (1 + Math.max(0, 60 - I.s) / 80) * (I.s >= 75 ? .95 : 1) / 1e3) * 1e3;
  neg.res = Math.round(neg.dem * (.88 + rg() * .12) / 1e3) * 1e3;
  if (cid !== 'ME' && cid !== 'FREE' && cid !== 'ABR' && g.clubs[cid]) {
    const c = g.clubs[cid], t3 = [...c.sq].sort((a, b) => b.r - a.r).slice(0, 3);
    if (t3.includes(p) && p.ct >= 2 && rg() < .5) neg.nfs = 1;
  }
  if (cid !== 'ME' && p.r >= LVL[g.div] + 2 && rg() < .35) {
    const o = Object.values(g.clubs).filter(c => c.id !== cid && c.div >= g.div && c.bud * .15 >= val(p) * .8);
    if (o.length) neg.rival = pick(o).n;
  }
  if (I.s < 20 || (I.s < 30 && rg() < .5)) {
    neg.stage = 'done';
    neg.msg = cid === 'ME' ? `${p.n} ne veut pas prolonger. Il étudiera les offres en fin de contrat.` : `${p.n} ne veut pas entendre parler de ton club. Son agent a raccroché.`;
  }
  return neg;
}

/** Offre au club vendeur : f fois le prix demandé (contre-proposition possible, trois refus et c'est fini) */
export function negClub(g: GameState, neg: Neg, f: number): void {
  const m = rvRemise(neg), fee = Math.round(neg.ask * m * f / 1e4) * 1e4;
  if (g.dncg && g.dncg.ban && fee > 0) { neg.msg = 'La DNCG t’interdit de recruter à titre onéreux.'; return; }
  if (neg.nfs && fee < neg.floor * 1.5 * m) {
    neg.tries++;
    neg.msg = neg.tries >= 3 ? 'Le club met fin aux discussions : il n’est pas vendeur.' : `« Il n’est pas à vendre. » Seule une offre hors norme (au moins ${money(Math.round(neg.floor * 1.5 * m / 1e4) * 1e4)}) pourrait les faire changer d’avis.`;
    if (neg.tries >= 3) neg.stage = 'done';
    return;
  }
  if (fee >= neg.floor * m) { neg.fee = fee; neg.stage = 'player'; neg.msg = `Accord avec le club pour ${money(fee)}. Reste à convaincre le joueur.`; return; }
  neg.tries++;
  if (fee >= neg.floor * m * .85 && neg.tries < 3) {
    neg.ask = Math.round(neg.floor * (1 + random() * .06) / 1e4) * 1e4;
    neg.msg = `Offre refusée, mais le club fait une contre-proposition à ${money(Math.round(neg.ask * m / 1e4) * 1e4)}.`;
    return;
  }
  neg.msg = neg.tries >= 3 ? 'Le club met fin aux discussions.' : neg.tries === 2 ? 'Nouveau refus. Le club commence à perdre patience.' : 'Offre refusée : on est loin du compte.';
  if (neg.tries >= 3) neg.stage = 'done';
}

/**
 * Offre de salaire au joueur : f fois sa demande (plafond de la DNCG, club concurrent, trois refus).
 * Accord : prolongation, ou arrivée (indemnité en trois fois, agent 8 %, prime de signature, indemnité de formation
 * pour un jeune libre).
 */
export function negPlayer(g: GameState, neg: Neg, f: number): void {
  const p = (neg.cid === 'ME' ? S(g, neg.id) : findP(g, neg.cid, neg.id))!, kf = fixeK(neg, p), w = Math.round(neg.dem * kf * f / 1e3) * 1e3;
  const bill = wageBill(g) - (neg.cid === 'ME' ? p.w : 0) + w;
  if (g.dncg && g.dncg.cap && bill > g.dncg.cap) { neg.msg = `Impossible : la DNCG plafonne ta masse salariale à ${money(g.dncg.cap)} (tu serais à ${money(bill)}).`; return; }
  {
    const res = neg.res * kf * (neg.rival && neg.ptries > 0 ? 1.12 : 1), fr = clauseFrein(neg);
    const ok = w >= res && random() < (fr ? cl(cl(.35 + neg.I.s / 80, .5, .97) - fr, .3, .97) : cl(.35 + neg.I.s / 80, .5, .97));
    if (!ok) {
      neg.ptries++;
      if (neg.ptries >= 3 || (neg.rival && neg.ptries >= 2 && random() < .5)) {
        neg.stage = 'done';
        neg.msg = neg.rival && neg.cid !== 'ME' ? `${p.n} a signé à ${neg.rival}.` : neg.cid === 'ME' ? `${p.n} refuse de prolonger.` : `${p.n} a choisi un autre projet.`;
        return;
      }
      if (w >= res) { neg.msg = `${p.n} hésite encore… Il demande à réfléchir. Une dernière marque de confiance pourrait le décider.`; return; }
      const nd = kf === 1 ? Math.round(Math.max(neg.dem, res * 1.03) / 1e3) * 1e3 : Math.max(neg.dem, res * 1.03 / kf);
      neg.msg = `Refusé. Son agent fait savoir qu’il ne descendra pas sous ${money(Math.round(nd * kf / 1e3) * 1e3)} par saison${kf !== 1 ? ' de fixe' : ''}${neg.rival && neg.cid !== 'ME' ? ` : ${neg.rival} est aussi sur le coup` : ''}.`;
      neg.dem = nd;
      return;
    }
  }
  const bonus = Math.round(w * (neg.cid === 'FREE' ? .5 : .15)), fee = neg.fee || 0, agent = Math.round(fee * .08);
  if (neg.cid === 'ME') {
    p.w = w; p.ct += neg.yrs; g.cash -= bonus; p.mor = cl(p.mor! + 10);
    const k = clauses(g, neg, p, w), rv = p.k?.rv;
    if (k || rv) p.k = { ...k, ...(rv ? { rv } : {}) }; else delete p.k;
    log(g, `${p.n} prolonge de ${neg.yrs} an${neg.yrs > 1 ? 's' : ''} (${money(w)}/saison brut, prime ${money(bonus)}${k ? ', ' + clauseTxt(k) : ''}).`);
    neg.stage = 'done'; neg.msg = 'Signature !';
    return;
  }
  const now = neg.inst ? Math.round(fee * .4) : fee;
  if (fee) setRec(g, 'tin', fee, `${p.n} pour ${money(fee)} (${g.year}-${g.year + 1})`);
  if (g.sea) g.sea.tin += fee;
  g.cash -= now + agent + bonus;
  if (neg.inst && fee > now) { const r = fee - now; g.dues.push({ s: g.season + 1, amt: Math.round(r / 2), lbl: p.n }, { s: g.season + 2, amt: r - Math.round(r / 2), lbl: p.n }); }
  let ind = 0;
  if (neg.cid === 'FREE' && p.age <= 23) { ind = Math.round(120e3 * sq2(g)); g.cash -= ind; }
  const from = neg.cid === 'ABR' ? p.club! : neg.cid === 'FREE' ? 'libre' : g.clubs[neg.cid].n;
  removeP(g, neg.cid, p);
  if (g.clubs[neg.cid]) g.clubs[neg.cid].bud += fee;
  g.short = g.short.filter(x => x.p.id !== p.id);
  p.w = w; p.ct = neg.yrs; p.from = from;
  {
    const k = clauses(g, neg, p, w);
    const kk: Contrat = { ...k, ...(neg.rv && fee ? { rv: { c: from, pct: neg.rv, px: fee } } : {}) };
    if (Object.keys(kk).length) p.k = kk; else delete p.k;
  }
  own(g, p); g.sq.push(p);
  g.supp = cl(g.supp + 2); g.coach.conf = cl(g.coach.conf + 4);
  setForm(g);
  log(g, `Signature de ${p.n} (${rl(p)}, ${p.r}) : ${fee ? money(fee) + (neg.inst ? ' (40 % maintenant)' : '') + ', ' : ''}${money(w)}/saison sur ${neg.yrs} ans, agent ${money(agent)}, prime ${money(bonus)}${ind ? ', indemnité de formation ' + money(ind) : ''}${p.k ? ', ' + clauseTxt(p.k) : ''}.`);
  g.news.unshift(`${p.n} rejoint ${g.club.name}${fee ? ' (' + money(fee) + ')' : ''}`);
  neg.stage = 'done'; neg.msg = 'Signature !';
}

/** Les clauses en clair (journal, fiche du joueur) */
export function clauseTxt(k: Contrat): string {
  return [k.pm && `prime de ${money(k.pm)} par match joué`, k.cd && 'clause de descente (−30 %)', k.pu && `prime de montée de ${money(k.pu)}`,
    k.cl && `clause libératoire de ${money(k.cl)}`, k.rv && `${Math.round(k.rv.pct * 100)} % de la plus-value à ${k.rv.c}`].filter(Boolean).join(', ');
}

/** Prêt d'un de nos joueurs jusqu'à la fin de saison, à un club tiré au hasard de notre division ou en dessous */
export function loanOut(g: GameState, p: Player): void {
  const c = shuffle(g.L.flatMap((ids, dv) => dv <= g.div ? ids.filter(x => x !== 'ME') : []).map(id => g.clubs[id]))[0];
  if (!c) return;
  g.sq = g.sq.filter(x => x !== p);
  p.lo = 'ME'; c.sq.push(p);
  log(g, `${p.n} est prêté à ${c.n} jusqu’à la fin de saison.`);
}
/** Nos joueurs prêtés, avec leur club d'accueil */
export const loanedOut = (g: GameState): { p: Player; c: Club }[] =>
  Object.values(g.clubs).flatMap(c => c.sq.filter(p => p.lo === 'ME').map(p => ({ p, c })));
