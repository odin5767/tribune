// Finances du club : salaires, billetterie, abonnements, bilan de chaque journée, contrôle de la DNCG.
// Portage fidèle de core.js, sim.js, season.js et ui.js (aboSales). Même ordre de tirages au hasard.
import type { GameState } from '../types.ts';
import { DIV } from '../data/football.ts';
import { CH, MEDS } from '../data/economy.ts';
import { cl, R } from '../util/random.ts';
import { covN, infUpkeep, licOK, lv, sq2 } from './stadium.ts';
import { eqShare, spTotal } from './sponsors.ts';

/** Montant lisible : « 1,25 M€ », « 340 k€ », « −80 k€ » */
export const money = (n: number): string => {
  const s = n < 0 ? '−' : '';
  n = Math.abs(n);
  return s + (n >= 1e6 ? (n / 1e6).toFixed(2).replace('.', ',') + ' M€' : Math.round(n / 1e3) + ' k€');
};

// ---- Masse salariale (annuelle, brute) ----
/** Salaires des joueurs (les joueurs prêtés par un autre club ne coûtent rien ici) */
export const playerWages = (g: GameState): number => g.sq.reduce((a, p) => a + (p.lo ? 0 : p.w), 0);
export const medSal = (g: GameState): number => (MEDS.doc.sal[g.med.doc] + MEDS.kine.sal[g.med.kine]) * sq2(g);
export const scoutSal = (g: GameState): number => g.scouts.reduce((a, s) => a + s.sal, 0);
export const acadCost = (g: GameState): number => g.acad.length * 5e3 * sq2(g);
/** Masse salariale suivie par la DNCG : joueurs + entraîneur */
export const wageBill = (g: GameState): number => playerWages(g) + g.coach.sal;

/** Bonus de forme : +0,3 par victoire et −0,3 par défaite sur les 5 derniers matchs */
export const formB = (g: GameState): number => {
  const f = g.form5.slice(-5);
  return f.length ? f.reduce((a, k) => a + (k === 'V' ? 1 : k === 'D' ? -1 : 0), 0) * .3 : 0;
};

// ---- Billetterie ----
/**
 * Affluence d'un match à domicile. kind : L (championnat), C (coupe, −20 %), E (Europe, +40 %) ; derby +30 %.
 * Les abonnés viennent toujours ; le reste dépend du prix (élasticité), plafonné par la jauge
 * (70 % si le stade ne respecte pas la licence).
 */
export function attendance(g: GameState, oppId: string, kind: 'L' | 'C' | 'E'): number {
  return attendanceAt(g, oppId, kind, R(.92, 1.08));
}
/** Affluence pour un aléa donné (1 : affluence attendue, sans tirage) */
export function attendanceAt(g: GameState, oppId: string, kind: 'L' | 'C' | 'E', alea: number): number {
  const d = DIV[g.div], pf = cl(1.5 - .5 * g.price / d.ref, .15, 1.4);
  let dem = d.dem * (.55 + g.supp / 90) * (1 + formB(g) / 6) * (1 + .02 * covN(g) + .04 * lv(g, 'ecr'));
  const capE = licOK(g, g.div) ? g.cap : Math.round(g.cap * .7);
  if (oppId === g.rival) dem *= 1.3;
  // public potentiel de la ville (vraie ville choisie à la création)
  if (g.club.pub) dem *= g.club.pub;
  // groupes de supporters (src/events/supporters.ts) : les familles remplissent (ou boudent) le stade, la tribune debout attire
  if (g.opt?.grp && g.grp) dem *= 1 + (g.grp.f - 50) / 250 + (g.grp.deb ? .03 : 0);
  if (kind === 'C') dem *= .8;
  if (kind === 'E') dem *= 1.4;
  const abo = g.abo ? g.abo.n : 0;
  return Math.round(Math.min(capE, abo + Math.max(0, dem - abo) * pf * alea));
}

/** Recette d'un match à domicile : billets (hors abonnés en championnat), loges, buvettes ; moitié en coupe */
export function gateOf(g: GameState, att: number, kind: 'L' | 'C' | 'E'): number {
  const pr = kind === 'E' ? g.price * 1.6 : g.price;
  let gate = (att - (kind === 'L' && g.abo ? Math.min(att, g.abo.n) : 0)) * pr
    + (kind === 'L' ? g.loges * DIV[g.div].loge : 0) + att * [1.5, 3, 4.5][lv(g, 'buv')];
  if (kind === 'C') gate *= .5;
  return gate;
}

/** Nombre d'abonnés vendus si l'abonnement coûte x fois le prix de 17 matchs (x = 0,5 / 0,7 / 0,9) */
export const aboSales = (g: GameState, x: number): number => {
  const d = DIV[g.div];
  return Math.round(Math.min(g.cap * .65, d.dem * (g.club.pub || 1) * (.2 + g.supp / 220) * (1.45 - x) * (1 + formB(g) / 8)));
};

// ---- Bilan d'une journée (1/34 de l'année) ----
/**
 * Recettes : droits TV (30 % retenus en L2 et L1 pour les primes de classement), sponsors, boutique.
 * Dépenses : salaires chargés, staff, entretien du stade, remboursement de la dette, médecins, recruteurs, académie.
 * Plus les primes de victoire des sponsors.
 */
export function weekFin(g: GameState): void {
  const d = DIV[g.div], pay = g.debt > 0 ? Math.min(g.debt, Math.max(5e3, g.debt / 200)) : 0;
  const sea = g.sea!, last = g.last!;
  if (last.k === 'V' && g.spons) {
    const wb = Object.values(g.spons.c).reduce((a, c) => a + (c && c.bon && c.bon.t === 'win' ? c.bon.v : 0), 0);
    if (wb) { g.cash += wb; sea.rev += wb; }
  }
  if (g.spons) g.sponsor = spTotal(g);
  const inc = (d.tv * (g.div > 0 ? .7 : 1) + g.sponsor) / 34 + (g.supp + g.media) * d.mer / 100 * (1 + eqShare(g)) * (1 + .25 * lv(g, 'bou'));
  const out = (wageBill(g) * CH + d.staff) / 34 + infUpkeep(g) / 34 + pay + (medSal(g) + scoutSal(g) + acadCost(g)) / 34;
  g.cash += inc - out; g.debt -= pay;
  sea.rev += inc; sea.exp += out; sea.cash.push(g.cash);
  last.inc = inc + (last.gate || 0); last.out = out;
}

// ---- DNCG ----
/** Produits prévus de la saison : TV, sponsors, billetterie (17 matchs à domicile), boutique, loges */
export function projProd(g: GameState): number {
  const d = DIV[g.div];
  return d.tv + (g.spons ? spTotal(g) : d.sp) + Math.min(g.cap, d.dem * (.55 + g.supp / 90)) * d.ref * 17
    + (g.supp + g.media) * d.mer * 34 / 100 + g.loges * d.loge * 17;
}

export type DncgResult = { over: string } | { txt: string };

/**
 * Passage devant la DNCG (été). Selon la masse salariale chargée rapportée aux produits prévus et la situation nette :
 * rétrogradation administrative (ou fin de partie en Ligue 3), encadrement avec ou sans interdiction de recruter,
 * avertissement, ou budget validé. Modifie g.dncg, et g.div / g.L en cas de rétrogradation.
 */
export function dncgReview(g: GameState): DncgResult {
  const d = DIV[g.div], prod = projProd(g), ms = wageBill(g) * CH, ratio = ms / prod;
  const owed = g.dues.reduce((a, x) => a + x.amt, 0) - g.recv.reduce((a, x) => a + x.amt, 0);
  const net = g.cash - owed - g.debt * .15;
  g.dncg = null;
  const pct = Math.round(ratio * 100);
  if (net < -.6e6 * d.dm && ratio > .85) {
    if (g.div === 0) return { over: 'La DNCG prononce la rétrogradation administrative : le club ne peut pas repartir en Ligue 3. Tu rends les clés.' };
    const me = g.L[g.div].indexOf('ME');
    g.L[g.div].splice(me, 1);
    const lower = g.L[g.div - 1].map(id => g.clubs[id]).sort((a, b) => b.s - a.s)[0];
    g.L[g.div - 1] = g.L[g.div - 1].filter(x => x !== lower.id);
    g.L[g.div].push(lower.id);
    lower.div = g.div;
    g.div = (g.div - 1) as GameState['div'];
    g.L[g.div].push('ME');
    g.dncg = { cap: Math.round(wageBill(g) * .9), ban: true };
    return { txt: `<b>DNCG : rétrogradation administrative en ${DIV[g.div].n}</b> (masse salariale = ${pct} % des produits, trou de ${money(-net)}). Encadrement et interdiction de recruter.` };
  }
  if (ratio > .8 || net < 0) {
    g.dncg = { cap: Math.round(wageBill(g)), ban: net < -.2e6 * d.dm };
    return { txt: `<b>DNCG : encadrement de la masse salariale</b>${g.dncg.ban ? ' et <b>interdiction de recruter à titre onéreux</b>' : ''} (masse salariale chargée = ${pct} % des produits prévus).` };
  }
  if (ratio > .7) return { txt: `DNCG : avertissement. Masse salariale chargée = ${pct} % des produits prévus.` };
  return { txt: `DNCG : budget validé sans mesure (${pct} % des produits en salaires chargés).` };
}
