// Fin de saison de notre club : bilan, objectif, trophées, montée ou descente, intersaison de l'effectif, DNCG.
// Portage fidèle de season.js (seasonEnd, ourRoll), même ordre de tirages au hasard et mêmes textes.
import type { GameState, Player } from '../types.ts';
import { palmares } from './palmares.ts';
import { DIV, LVL } from '../data/football.ts';
import { CH, EUP } from '../data/economy.ts';
import { cl, pick, R, random, RI } from '../util/random.ts';
import { dncgReview, money, wageBill } from '../economy/finances.ts';
import { infUpkeep, licOK, lv, sq2 } from '../economy/stadium.ts';
import { acadCap, celebrate, clubName, esc, genKid, leaveClub, own, setRec, xiAvg } from '../world/ourclub.ts';
import { mkP } from '../world/players.ts';
import { worldFast } from './playoffs.ts';
import { ageP, aiRoll, worldMoves } from './offseason.ts';
import { table } from './standings.ts';
import { trophees } from './trophees.ts';
import { assemblee } from '../events/assemblee.ts';

/**
 * Intersaison de notre effectif (lignes du bilan ajoutées à `lines`) : vieillissement, saison archivée,
 * retraites, fins de contrat (indemnités de formation pour nos jeunes de 23 ans au plus), retours de prêt,
 * académie (un an de plus, départ à 17 ans sans contrat, nouvelle promotion U11), intérêts de la dette.
 * dn : nom de la division de la saison écoulée.
 */
export function ourRoll(g: GameState, lines: string[], dn: string): void {
  const d = { n: dn };
  // nos joueurs
  const ret: Player[] = [], exp: Player[] = [], loans: Player[] = [], prog: string[] = [];
  g.sq.forEach(p => {
    const dlt = ageP(p, 1, g.coach.jeu, g.train);
    if (dlt >= 3) prog.push(`${p.n} (+${dlt})`);
    (p.h = p.h || []).push([g.season + 1, p.r]);
    (p.sh = p.sh || []).push({ s: g.season, d: d.n, mj: p.mj, g: p.g, pd: p.pd || 0, m: p.mj ? Math.round(p.nt! / p.mj * 10) / 10 : null });
    Object.assign(p, { g: 0, mj: 0, pd: 0, nt: 0, cj: 0, sus: 0, inj: 0, tl: 0, fit: 100 });
    p.ct--;
    if (p.loan) loans.push(p);
    else if (p.age >= 35 || (p.age >= 33 && random() < .35)) ret.push(p);
    else if (p.ct <= 0) exp.push(p);
  });
  ret.forEach(p => leaveClub(g, p, 'retraite'));
  exp.forEach(p => leaveClub(g, p, 'fin de contrat'));
  const gone = new Set([...ret, ...exp, ...loans]);
  g.sq = g.sq.filter(p => !gone.has(p));
  exp.forEach(p => { p.ct = 0; g.free.push(p); });
  let ind = 0;
  exp.forEach(p => { if (p.aca && p.age <= 23) ind += 150e3 * sq2(g); });
  if (ind) { g.cash += ind; lines.push(`Indemnités de formation pour nos jeunes partis libres : ${money(ind)}.`); }
  if (prog.length) lines.push(`Belles progressions : ${prog.slice(0, 5).map(esc).join(', ')}.`);
  if (ret.length) lines.push(`Retraite : ${ret.map(p => esc(p.n)).join(', ')}.`);
  if (exp.length) lines.push(`Fin de contrat, départ libre : ${exp.map(p => esc(p.n)).join(', ')}.`);
  if (loans.length) lines.push(`Retour de prêt chez leur club : ${loans.map(p => esc(p.n)).join(', ')}.`);
  // prêtés revenant
  const back: Player[] = [];
  Object.values(g.clubs).forEach(c => {
    c.sq = c.sq.filter(p => {
      if (p.lo === 'ME') {
        p.lo = null;
        ageP(p, 0, 50, 1);
        p.r = Math.min(p.pot, p.r + RI(1, 3));
        own(g, p); g.sq.push(p); back.push(p);
        return false;
      }
      return true;
    });
  });
  if (back.length) lines.push(`Retour de nos prêtés : ${back.map(p => `${esc(p.n)} (note ${p.r})`).join(', ')}.`);
  // académie
  const left: { n: string }[] = [];
  g.acad.forEach(k => { k.age++; k.r = Math.round(Math.min(k.pot, k.r + RI(3, 6) + g.form + lv(g, 'int') + (g.coach.jeu - 50) / 15 + g.train * .5)); });
  g.acad = g.acad.filter(k => { if (k.age > 16) { left.push(k); return false; } return true; });
  if (left.length) lines.push(`Académie : faute de contrat pro, ${left.map(k => esc(k.n)).join(', ')} quitte${left.length > 1 ? 'nt' : ''} le club.`);
  let nw = 0;
  for (let i = 0; i < 2 + g.form + lv(g, 'int') && g.acad.length < acadCap(g); i++) { g.acad.push(genKid(g, 10)); nw++; }
  if (nw) lines.push(`Nouvelle promotion U11 : ${nw} enfant${nw > 1 ? 's' : ''}.`);
  // Intérêts de la dette : 5 % par an (appliqués deux fois par erreur jusqu'à la version 0.5, soit +10,25 %)
  g.debt = Math.round(g.debt * 1.05);
}

/**
 * Fin de saison de notre club. Prépare la fenêtre de bilan (g.modal) : 'season' (saison suivante),
 * 'n2' (relégation en National 2) ou 'over' (renvoi du président, rétrogradation administrative).
 * Applique aussi l'intersaison du monde (worldMoves, aiRoll) et le passage devant la DNCG.
 */
export function seasonEnd(g: GameState): void {
  const d = DIV[g.div], tb = table(g, g.div), rank = tb.findIndex(t => t.id === 'ME') + 1, obj = g.obj || 0, lines: string[] = [];
  lines.push(`Classement final : <b>${rank}e</b> de ${d.n}.`);
  g.poRes.forEach(l => lines.push(l));
  const ts = [...g.sq].sort((a, b) => b.g! - a.g!)[0];
  if (ts && ts.g) lines.push(`Meilleur buteur : ${esc(ts.n)}, ${ts.g} but${ts.g > 1 ? 's' : ''}.`);
  // trophées de la saison (réglage : rien sans lui)
  if (g.opt?.troph) lines.push(...trophees(g));
  const mv = g.mv!;
  const up =(mv.up[g.div] || []).includes('ME');
  let down = (mv.down[g.div] || []).includes('ME');
  const met = obj === 0 ? !down : obj === 1 ? rank <= 8 : (g.div < 2 ? up : rank <= 3);
  if (met) { g.actio = cl(g.actio + 12 + obj * 6); g.supp = cl(g.supp + 5); lines.push('Objectif atteint. Les actionnaires lèvent leur coupe de crémant.'); }
  else { g.actio = cl(g.actio - 8 - obj * 8); lines.push('Objectif manqué. L’assemblée générale a été… tendue.'); }
  // assemblée générale des actionnaires (réglage : rien sans lui) : vote, puis le dossier « ag »
  const agOver = g.opt?.ag ? assemblee(g, met, lines) : null;
  if (rank === 1 && g.div < 2) celebrate(g, `Champion de ${d.n}`, 'league', 'Le titre est au bout. Le kop envahit la pelouse.');
  if (g.div === 2 && rank === 1) {
    g.titles++;
    celebrate(g, 'Champion de France', 'league', 'Le plus beau des trophées. La ville est en fête toute la nuit.');
    lines.push('<b>CHAMPION DE FRANCE !</b> Le trophée trône dans ton bureau.');
  }
  if (g.div === 2 && rank <= 5) {
    const c = rank <= 3 ? 'LDC' : rank === 4 ? 'LE' : 'LC';
    if (!g.euNext || c === 'LDC') g.euNext = c;
    lines.push(`Qualifié pour la ${EUP[g.euNext].n} la saison prochaine.`);
  }
  g.hist.push({ s: g.season, y: g.year, d: d.n, r: rank, b: ts && ts.g ? `${ts.n} (${ts.g})` : '' });
  g.po = null;
  if (g.sea) {
    const a = g.sea.att;
    g.fin.push({ y: g.year, d: d.n, r: rank, rev: g.sea.rev, exp: g.sea.exp, tin: g.sea.tin, tout: g.sea.tout,
      att: a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0, cash: g.cash });
  }
  let over: string | null = agOver, toN2 = false;
  if (down && g.div === 0) {
    // 30 % de chances d'être repêché : un autre club de Ligue 3 perd sa licence
    if (random() < .3) {
      const cand = g.L[0].filter(id => id !== 'ME' && !mv.down[0].includes(id) && !(mv.up[0] || []).includes(id));
      const v = pick(cand);
      mv.down[0] = mv.down[0].filter(x => x !== 'ME').concat(v);
      down = false;
      lines.push(`<b>Repêché !</b> ${esc(clubName(g, v))} n’obtient pas sa licence et est rétrogradé administrativement. Ton club reste en Ligue 3.`);
      g.news.unshift(`${clubName(g, v)} rétrogradé administrativement, ${g.club.name} repêché`);
    } else toN2 = true;
  }
  if (g.actio <= 0) over = over || 'L’assemblée générale te remercie pour « ton engagement ». Traduction : dehors.';
  // Part des droits TV au classement (L2 et L1)
  if (g.div > 0) {
    const bon = Math.round(DIV[g.div].tv * 18 * .3 * (18 - rank) / 153);
    if (bon > 0) { g.cash += bon; lines.push(`Droits TV, part au classement : ${money(bon)}.`); }
  }
  setRec(g, 'best', g.div * 100 + (19 - rank), `${rank}e de ${d.n} en ${g.year}-${g.year + 1}`);
  if (over) { g.over = over; g.modal = { k: 'over', lines }; return; }
  palmares(g);
  worldMoves(g);
  if (up && rank !== 1) celebrate(g, `Montée en ${DIV[g.div + 1].n}`, 'up', 'La montée est validée. Le bus à impériale est réservé.');
  if (up) {
    const ub = g.spons ? Object.values(g.spons.c).reduce((a, c) => a + (c && c.bon && c.bon.t === 'up' ? c.bon.v : 0), 0) : 0;
    g.div = (g.div + 1) as GameState['div'];
    g.supp = cl(g.supp + 10); g.media = cl(g.media + 8);
    lines.push(`<b>MONTÉE en ${DIV[g.div].n} !</b>`);
    if (ub) { g.cash += ub; lines.push(`Primes de montée versées par les sponsors : ${money(ub)}.`); }
    const pu = g.sq.filter(p => p.k?.pu);
    if (pu.length) {
      const t = pu.reduce((a, p) => a + p.k!.pu!, 0);
      g.cash -= t; pu.forEach(p => { delete p.k!.pu; if (!Object.keys(p.k!).length) delete p.k; });
      lines.push(`Primes de montée prévues aux contrats : ${money(t)} versés à ${pu.length} joueur${pu.length > 1 ? 's' : ''}.`);
    }
  } else if (down && toN2) {
    clauseDescente(g, lines);
    g.supp = cl(g.supp - 15); g.actio = cl(g.actio - 15);
    lines.push('<b>Relégation en National 2.</b> Le club quitte le monde professionnel.');
  } else if (down) {
    clauseDescente(g, lines);
    g.div = (g.div - 1) as GameState['div'];
    g.supp = cl(g.supp - 10); g.actio = cl(g.actio - 10);
    lines.push(`<b>Relégation en ${DIV[g.div].n}.</b>`);
  }
  ourRoll(g, lines, d.n);
  aiRoll(g);
  if (toN2) {
    if (g.actio <= 15) { g.over = 'Relégation en National 2 : les actionnaires ont changé les serrures de ton bureau.'; g.modal = { k: 'over', lines }; return; }
    g.n2 = 1; g.dncg = null; g.season++;
    lines.push('Les actionnaires te laissent une chance de remonter. Prochaine étape : une saison en National 2.');
    g.modal = { k: 'n2', lines };
    return;
  }
  // DNCG
  const dn = dncgReview(g);
  lines.push((dn as { txt: string }).txt);
  if ('over' in dn) { g.over = dn.over; g.modal = { k: 'over', lines }; return; }
  if (!licOK(g, g.div)) lines.push(`<b>Licence club : ton stade ne respecte pas le cahier des charges de la ${DIV[g.div].n}.</b> Tes matchs à domicile seront délocalisés tant que ce n’est pas corrigé (voir l’écran Stade).`);
  if (g.sq.length < 18) lines.push('<b>Attention : effectif trop court.</b> Recrute au mercato ou fais signer des jeunes.');
  g.season++;
  g.pendingSeason = true;
  g.modal = { k: 'season', lines };
}

/**
 * Une saison en National 2, jouée d'un coup. Clauses de relégation (60 % des salaires de plus de 150 k€ partent),
 * effectif complété à 18 avec des joueurs du niveau amateur, statistiques simulées, bilan financier amateur,
 * classement selon la force du onze (seul le premier remonte), saison du monde sans nous (worldFast),
 * intersaison de notre effectif. Prépare g.modal : 'season' (remontée), 'n2' (une saison de plus) ou 'over'.
 */
export function n2Season(g: GameState): void {
  const lines: string[] = [], y = 2025 + g.season;
  g.year = y;
  const big = g.sq.filter(p => p.w > 150e3 && !p.loan && random() < .6);
  big.forEach(p => { leaveClub(g, p, 'relégation'); g.sq = g.sq.filter(x => x !== p); p.ct = 1; g.free.push(p); });
  if (big.length) lines.push(`Clause de relégation activée : ${big.map(p => esc(p.n)).join(', ')} quitte${big.length > 1 ? 'nt' : ''} le club.`);
  while (g.sq.length < 18) {
    const pos = (['G', 'D', 'D', 'M', 'M', 'A'] as const).find(ps => g.sq.filter(p => p.pos === ps).length < ({ G: 2, D: 6, M: 6, A: 4 })[ps]) || 'M';
    const r = LVL[0] - RI(5, 9), p = mkP(pos, r, RI(18, 24), r + RI(2, 10));
    p.w = 25e3; p.ct = 2; p.from = 'National 2';
    own(g, p); g.sq.push(p);
  }
  g.sq.forEach(p => {
    p.mj = RI(10, 30);
    p.g = p.pos === 'A' ? RI(3, 14) : p.pos === 'M' ? RI(0, 6) : RI(0, 2);
    p.nt = p.mj * R(6.2, 7.2);
  });
  const bal = Math.round(.7e6 + g.supp * 6e3 - wageBill(g) * CH * .85 - infUpkeep(g) * .6 - .3e6);
  g.cash += bal;
  lines.push(`Bilan financier de la saison amateur : ${money(bal)}.`);
  const s = xiAvg(g) + (g.coach.tac - 50) * .1 + g.train * 1.2, rk = cl(Math.round((51 - s) / 1.4 + R(-3, 3)) + 1, 1, 16);
  lines.unshift(`Saison ${y}-${y + 1} en National 2 : <b>${rk === 1 ? '1er' : rk + 'e'}</b> du groupe.`);
  const ts = [...g.sq].sort((a, b) => b.g! - a.g!)[0];
  g.hist.push({ s: g.season, y, d: 'National 2', r: rk, b: ts ? `${ts.n} (${ts.g})` : '' });
  worldFast(g);
  ourRoll(g, lines, 'National 2');
  g.season++;
  if (rk === 1) {
    // le plus faible club de Ligue 3 disparaît, nous prenons sa place
    const w = g.L[0].map(id => g.clubs[id]).sort((a, b) => a.s - b.s)[0];
    g.L[0] = g.L[0].filter(x => x !== w.id);
    (g.gone = g.gone || {})[w.id] = { n: w.n, s: w.s };
    delete g.clubs[w.id];
    g.L[0].push('ME');
    g.div = 0; g.n2 = 0;
    g.actio = cl(g.actio + 15); g.supp = cl(g.supp + 12);
    celebrate(g, 'Remontée en Ligue 3', 'up', 'Un an au purgatoire, et le club retrouve le monde professionnel.');
    lines.push('<b>Premier du groupe : remontée en Ligue 3 !</b>');
    g.modal = { k: 'season', lines };
  } else {
    g.actio = cl(g.actio - 8);
    lines.push(rk <= 4 ? 'Pas loin… mais seul le premier remonte.' : 'Une saison difficile chez les amateurs.');
    if (g.actio <= 0) { g.over = 'Les actionnaires jettent l’éponge après cette saison en National 2.'; g.modal = { k: 'over', lines }; }
    else g.modal = { k: 'n2', lines };
  }
}

/** Clauses de descente : le salaire des joueurs concernés baisse de 30 % (une fois) */
function clauseDescente(g: GameState, lines: string[]): void {
  const cd = g.sq.filter(p => p.k?.cd);
  if (!cd.length) return;
  const avant = cd.reduce((a, p) => a + p.w, 0);
  cd.forEach(p => { p.w = Math.round(p.w * .7 / 1e3) * 1e3; delete p.k!.cd; if (!Object.keys(p.k!).length) delete p.k; });
  lines.push(`Clauses de descente : ${cd.length} salaire${cd.length > 1 ? 's' : ''} baissé${cd.length > 1 ? 's' : ''} de 30 % (${money(avant - cd.reduce((a, p) => a + p.w, 0))} d’économie par saison).`);
}
