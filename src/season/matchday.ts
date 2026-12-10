// Une journée de notre saison : notre match (moteur minute par minute), championnat, trêve, Coupe de France, Europe.
// Portage fidèle de sim.js (injure, ourMatch, playLeague, intlBreak, playCup, playEu, nextEntry, cupMine, euMine,
// nextOpp), même ordre de tirages au hasard. La boucle advance() viendra avec les dossiers du président.
import { actionsCles } from './avantMatch.ts';
import type { GameState, MatchEvent, Player } from '../types.ts';
import { CONS, DIV, EUC, POS, TOWNS } from '../data/football.ts';
import { CH, CUPP, CUPR, EUKO, EUP, INJ, REG } from '../data/economy.ts';
import { cl, pick, R, random, RI } from '../util/random.ts';
import { engine, oppSide } from '../engine/match.ts';
import { attendance, gateOf, money, weekFin } from '../economy/finances.ts';
import { licOK, lv } from '../economy/stadium.ts';
import { applyProj } from '../economy/projects.ts';
import { atv, short, val, wageOf } from '../world/players.ts';
import { bestXI } from '../world/lineup.ts';
import { celebrate, clubName, cSty, curD, fmtDs, intl, log, setRec, str, worstStarter, xi, xiAvg } from '../world/ourclub.ts';
import { scoutFind } from '../world/scouting.ts';
import { grpAmbiance, grpMatch } from '../events/supporters.ts';
import type { Db } from '../world/market.ts';
import { aiM, pens } from './fastmatch.ts';
import { rec, table } from './standings.ts';
import { multiplex, type Multiplex } from './multiplex.ts';

/** Match à rejouer en direct à l'écran (l'original le range dans la file globale liveQ) */
export interface LiveMatch {
  label: string; home: boolean; oid: string; hn: string; an: string; us: number; th: number; att: number; motm: string;
  evs: { m: number; t: string; me: number; txt: string }[];
  st: { poss: number; shU: number; shT: number; sotU: number; sotT: number };
  /** Dernière journée : les autres matchs de la division et le classement en direct */
  mx?: Multiplex;
}
/** File des matchs à montrer en direct (remplie seulement si g.opt.live) */
export const liveQ: LiveMatch[] = [];

/** Blessure de a à b semaines (moins longue avec un bon médecin, plus longue en cas de rechute) */
export function injure(g: GameState, p: Player | null | undefined, a: number, b: number, re?: number): void {
  if (!p) return;
  const d = Math.max(1, Math.round(RI(a, b) * (1 - .15 * g.med.doc) * (re ? 1.3 : 1)));
  p.inj = d; p.it = INJ.find(x => d <= x[0])![1]; p.fr = 0; p.spec = 0;
  g.injN = (g.injN || 0) + 1;
  (p.ih = p.ih || []).unshift({ s: g.season, d: fmtDs(curD(g)), it: p.it, w: d, re: !!re });
  log(g, `${p.n} ${re ? 'rechute' : 'blessé'} (${p.it}) : ${d} semaine${d > 1 ? 's' : ''} d’absence.`);
}

export interface OurResult { us: number; th: number; rs: number }

/**
 * Notre match : onze et banc, affluence et avantage du terrain (pelouse, remplissage ; neutre en finale de coupe),
 * moteur minute par minute, notes des joueurs, fatigue, blessures, cartons et suspensions, recette,
 * records, humeur des supporters et des actionnaires, moral, confiance de l'entraîneur.
 * kind : L championnat, C coupe, E Europe, P play-offs et barrages.
 */
export function ourMatch(g: GameState, opp: string, oppS: number, home: boolean, kind: 'L' | 'C' | 'E' | 'P', label: string): OurResult {
  // consigne du président pour ce match (gros match) ; une consigne d'une autre étape est oubliée
  const cons = g.cons && g.cons.ci === g.ci ? g.cons.k : null, C = cons ? CONS[cons] : null;
  if (g.cons) delete g.cons;
  // rotation : les titulaires les plus fatigués (hors gardien et joueur imposé) soufflent, ni titulaires ni remplaçants
  const rest = new Set<string>();
  if (C && C.repos) xi(g).filter(x => x.p && x.pos !== 'G' && x.p.id !== g.forced).map(x => x.p!)
    .sort((a, b) => a.fit! - b.fit!).slice(0, C.repos).forEach(p => rest.add(p.id));
  const L = rest.size ? bestXI(g.sq.filter(p => !rest.has(p.id)), g.coach.f!, true, g.forced ?? null) : xi(g), ps = L.filter(x => x.p), avg = ps.reduce((a, x) => a + x.p!.r, 0) / Math.max(1, ps.length), ids = new Set(ps.map(x => x.p!.id));
  const att = home ? attendance(g, opp, kind as 'L' | 'C' | 'E') : 0, fill = home ? att / g.cap : 0, neutral = /Finale/.test(label) && kind !== 'L' && kind !== 'P';
  const me = {
    name: g.club.name, me: true, f: g.coach.f, sty: cSty(g),
    xi: ps.map(x => ({ p: x.p!, pos: x.pos, sl: x.sl, e: x.e })),
    bench: g.sq.filter(p => !ids.has(p.id) && !rest.has(p.id) && !p.inj && !p.sus && !p.lo).sort((a, b) => b.r - a.r).slice(0, 9),
    bonus: str(g) - xiAvg(g) + R(-1.5, 1.5),
    ...(cons ? { cons } : {}),
  };
  const op = oppSide(opp, oppS, g.clubs, g.club.name);
  op.bonus += R(-2, 2);
  const A = home ? me : op, B = home ? op : me, hb = neutral ? 0 : home ? 1.2 + 2.5 * fill + .4 * lv(g, 'pel') + grpAmbiance(g) : 2.5;
  const r = engine(A, B, hb), M = home ? r.A : r.B, T = home ? r.B : r.A, us = M.g, th = T.g, rs = us > th ? 1 : us < th ? -1 : 0;
  const gl: Record<string, number> = {}, as: Record<string, number> = {}, sv: Record<string, number> = {}, sc: string[] = [];
  r.ev.forEach((e: MatchEvent) => {
    if (e.t === 'goal' && e.me) {
      if (e.sc) { e.sc.g!++; e.sc.tg = (e.sc.tg || 0) + 1; gl[e.sc.id] = (gl[e.sc.id] || 0) + 1; sc.push(short(e.sc.n)); }
      if (e.as) { e.as.pd!++; as[e.as.id] = (as[e.as.id] || 0) + 1; }
    }
    const save = e.sv as { p?: Player } | undefined;
    if (e.t === 'chance' && !e.me && save && save.p) sv[save.p.id] = (sv[save.p.id] || 0) + 1;
  });
  let motm: { p: Player; n: number } | null = null;
  const played = M.on.filter(x => x.p && x.min > 0);
  played.forEach(x => {
    const p = x.p, f = Math.min(1, x.min / 90);
    let n = 6.2 + rs * .35 * f + (gl[p.id] || 0) * .9 + (as[p.id] || 0) * .6 + (sv[p.id] || 0) * .2 + (p.r - avg) / 12 * f + R(-.7, .7) * f;
    if ((p.pos === 'G' || p.pos === 'D') && f > .5) { if (!th) n += .4; if (th >= 3) n -= .4; }
    n = Math.round(cl(n, 3.5, 10) * 10) / 10;
    p.mj!++; p.tm = (p.tm || 0) + 1; p.nt! += n; p.ln = [...(p.ln || []), n].slice(-5);
    if (!motm || n > motm.n) motm = { p, n };
    p.fit = cl(p.fit! - (9 + R(0, 4)) * f * (1.15 - atv(p, 'PHY') / 300) * (C?.apres ?? 1), 30, 100);
    p.mor = cl(p.mor! + 1);
    if (p.fr! > 0) { p.fr!--; if (random() < p.rk!) { injure(g, p, 2, 6, 1); return; } }
    if (random() < (.007 - g.train * .0015) * (1 - .12 * g.med.kine) * (1 - .12 * lv(g, 'pel')) * (1 - .08 * lv(g, 'mus')) * (1 + Math.max(0, 85 - p.fit) / 25) * f * (C?.apres ?? 1)) injure(g, p, 1, 6);
  });
  r.ev.forEach((e: MatchEvent) => {
    if (!e.me || !e.p) return;
    const p = e.p;
    if (e.t === 'inj' && !p.inj) injure(g, p, 1, 6);
    if (e.t === 'yel') { p.cj!++; if (kind === 'L' && p.cj! % 5 === 0) { p.sus = 1; log(g, `${p.n} est suspendu (5e carton jaune).`); } }
    if (e.t === 'red' && kind !== 'E') {
      p.cr!++; p.sus = /Deuxième/.test(e.txt) ? 1 : RI(1, 3);
      log(g, `Carton rouge pour ${p.n} : ${p.sus} match${p.sus > 1 ? 's' : ''} de suspension.`);
    }
  });
  // primes de match prévues aux contrats (part variable), chargées comme les salaires
  const prim = played.reduce((t, x) => t + (x.p.k?.pm || 0), 0);
  if (prim) { const c = Math.round(prim * CH); g.cash -= c; if (g.sea) { g.sea.exp += c; g.sea.prim = ((g.sea.prim as number) || 0) + c; } }
  let gate = 0;
  if (home) {
    gate = gateOf(g, att, kind as 'L' | 'C' | 'E'); g.cash += gate;
    if (g.sea) { g.sea.rev += gate; if (kind === 'L') g.sea.att.push(att); }
  }
  const scs: Record<string, number> = {};
  sc.forEach(n => scs[n] = (scs[n] || 0) + 1);
  const best = motm as { p: Player; n: number } | null;
  g.last = {
    home, oid: opp, opp: clubName(g, opp) || opp, us, th, k: rs > 0 ? 'V' : rs < 0 ? 'D' : 'N', att, gate, label,
    motm: best ? `${best.p.n} (${String(best.n).replace('.', ',')})` : '',
    sc: Object.entries(scs).map(([n, c]) => (c > 1 ? `${n} (${c})` : n)).join(', '),
  };
  // résumé en images (réglage) : les actions clés du match
  if (g.opt?.res) g.last.ev = actionsCles(r.ev.map(e => ({ m: Math.min(e.m, 90), t: e.t as string, me: e.me ? 1 : 0, txt: e.txt })));
  g.lastXI = new Set(played.map(x => x.p.id));
  {
    const on = clubName(g, opp) || opp, tx = `${us}-${th} contre ${on} (${label}, ${g.year}-${g.year + 1})`;
    if (us > th) setRec(g, 'win', us - th + us / 100, tx);
    if (th > us) setRec(g, 'loss', th - us + th / 100, tx);
    if (home) setRec(g, 'att', att, `${att.toLocaleString('fr-FR')} spectateurs contre ${on} (${g.year}-${g.year + 1})`);
  }
  // groupes de supporters (réglage : rien sans lui) : humeurs, banderoles, fumigènes, grève
  const fan = g.opt?.grp ? grpMatch(g, home && !neutral, rs, opp) : [];
  if (g.opt && g.opt.live) {
    const meN = g.club.name, opN = g.last.opp as string, pm = home ? r.poss : 100 - r.poss;
    liveQ.push({ label, home, oid: opp, hn: home ? meN : opN, an: home ? opN : meN, us, th, att, motm: g.last.motm as string,
      evs: r.ev.map(e => ({ m: Math.min(e.m, 90), t: e.t as string, me: e.me as number, txt: e.txt })).concat(fan).sort((a, b) => a.m - b.m), st: { poss: pm, shU: M.sh, shT: T.sh, sotU: M.sot, sotT: T.sot } });
  }
  const derby = opp === g.rival ? 2 : 1;
  g.supp = cl(g.supp + derby * (rs > 0 ? 1.6 : rs < 0 ? -1.6 : .2));
  g.actio = cl(g.actio + g.vol * (rs > 0 ? .8 : rs < 0 ? -1.1 : 0) * (1 + (g.obj || 0) * .3) * (kind === 'L' ? 1 : .5));
  g.morale = cl(g.morale * .8 + (rs < 0 ? -(1.3 - g.coach.hum / 150) : rs), -5, 5);
  g.coach.conf = cl(g.coach.conf + rs * 2);
  if (C) {
    // l'entraîneur n'aime pas qu'on lui dicte une tactique contraire à son style : s'il ne gagne pas, il le fait savoir
    const sty = g.coach.ps || g.coach.sty;
    if (sty && C.contre.includes(sty) && rs <= 0) {
      const d = Math.round(4 + g.coach.ego / 10);
      g.coach.conf = cl(g.coach.conf - d);
      log(g, `${g.coach.n} n’a pas digéré ta consigne (${C.n.toLowerCase()}) : « Je sais ce que j’ai à faire. » Confiance −${d}.`);
    } else log(g, `Consigne appliquée (${C.n.toLowerCase()}) contre ${clubName(g, opp) || opp}${rest.size ? ` : ${[...rest].map(id => short(g.sq.find(p => p.id === id)!.n)).join(', ')} au repos` : ''}.`);
  }
  g.sq.forEach(p => { if (p.sus! > 0 && !g.lastXI!.has(p.id) && kind === 'L') p.sus!--; });
  g.lastStats = { poss: home ? r.poss : 100 - r.poss, sh: M.sh, sot: M.sot, shT: T.sh, sotT: T.sot };
  return { us, th, rs };
}

/** Prochaine étape du calendrier qui nous concerne (championnat, barrages, trêve, nos tours de coupe et d'Europe) */
export function nextEntry(g: GameState) {
  for (let i = g.ci!; i < g.cal!.length; i++) {
    const e = g.cal![i];
    if (e.t === 'L' || e.t === 'PO' || e.t === 'I') return e;
    if (e.t === 'C' && cupMine(g, e)) return e;
    if (e.t === 'E' && euMine(g, e)) return e;
  }
  return null;
}
/** Ce tour de Coupe de France nous concerne-t-il ? (entrée au 5e tour en L3, au 7e en L2, en 32es en L1) */
export const cupMine = (g: GameState, e: { k?: number | string }): boolean => !!g.cup && g.cup.alive && (e.k as number) >= [0, 2, 4][g.div];
/** Cette journée européenne nous concerne-t-elle ? */
export const euMine = (g: GameState, e: { k?: number | string; md?: number }): boolean =>
  !!(g.eu && g.eu.alive && (e.k === 'lp' ? e.md! < (EUP[g.eu.comp].md as number) : e.k === g.eu.stage));

/** Notre prochain adversaire en championnat */
export function nextOpp(g: GameState) {
  const e = g.cal![g.ci!];
  if (!e) return null;
  if (e.t === 'L') {
    for (let d = 0; d < 3; d++) {
      const m = g.fix![d][e.r!].find(([a, b]) => g.L[d][a] === 'ME' || g.L[d][b] === 'ME');
      if (m) { const home = g.L[d][m[0]] === 'ME', id = g.L[d][home ? m[1] : m[0]]; return { home, id, n: clubName(g, id), s: g.clubs[id].s }; }
    }
  }
  return null;
}

/**
 * Journée de championnat (r = numéro) : tous les matchs des trois divisions (le nôtre au moteur), classements,
 * forme, moral des joueurs (titulaires, remplaçants frustrés, salaires trop bas), blessures qui guérissent,
 * bilan financier de la journée, supporters, actionnaires, médias, chantiers, recruteurs, journal.
 * db : base de vrais joueurs (facultative) pour les rapports des recruteurs.
 */
export function playLeague(g: GameState, e: { r: number }, db: Db | null = null): void {
  // dernière journée montrée en direct : multiplex (classement d'avant, résultats de la division ; aucun tirage)
  const mxOn = !!(g.opt && g.opt.live) && e.r === g.fix![g.div].length - 1, q0 = liveQ.length;
  const mxRows = mxOn ? table(g, g.div).map(t => ({ id: t.id, n: t.id === 'ME' ? g.club.name : clubName(g, t.id) || t.id, pts: t.pts, F: t.F, A: t.A })) : [];
  const mxRes: [string, string, number, number][] = [];
  for (let d = 0; d < 3; d++) g.fix![d][e.r].forEach(([a, b]) => {
    const A = g.L[d][a], B = g.L[d][b];
    if (A === 'ME' || B === 'ME') {
      const home = A === 'ME', opp = home ? B : A;
      const res = ourMatch(g, opp, g.clubs[opp].s, home, 'L', `${DIV[d].n} · J${e.r + 1}${opp === g.rival ? ' · Derby' : ''}`);
      const x = home ? res.us : res.th, y = home ? res.th : res.us;
      rec(g.tab![d], A, B, x, y);
      if (mxOn && d === g.div) mxRes.push([A, B, x, y]);
    } else { const [x, y] = aiM(g, A, B); rec(g.tab![d], A, B, x, y); if (mxOn && d === g.div) mxRes.push([A, B, x, y]); }
  });
  const lq = mxOn ? liveQ[q0] : undefined;
  if (lq) {
    const gm = (me: number) => lq.evs.filter(v => v.t === 'goal' && v.me === me).map(v => v.m);
    lq.mx = multiplex(g, g.div, mxRows, mxRes, lq.home ? [gm(1), gm(0)] : [gm(0), gm(1)]);
  }
  g.week = e.r + 1;
  if (g.sea) {
    ((g.sea.rk = (g.sea.rk as number[]) || []) as number[]).push(table(g, g.div).findIndex(t => t.id === 'ME') + 1);
    ((g.sea.sv = (g.sea.sv as number[]) || []) as number[]).push(g.sq.reduce((a, p) => a + val(p), 0));
  }
  const k = g.last!.k;
  g.form5.push(k); g.form5 = g.form5.slice(-5);
  const ids = g.lastXI!;
  g.sq.forEach(p => {
    if (ids.has(p.id)) p.mor = cl(p.mor! + .5);
    else if (!p.inj && p.age >= 20 && p.r >= worstStarter(g, p.pos) - 2) p.mor = cl(p.mor! - 1.5);
    if (p.tl) p.mor = cl(p.mor! - .5);
    if (p.w < wageOf(p) * .6) p.mor = cl(p.mor! - .4);
    p.mor! += (60 - p.mor!) * .02;
    if (p.inj! > 0) { p.inj!--; if (!p.inj) { p.fr = 3; p.rk = Math.max(.03, .12 - .03 * g.med.kine); } }
  });
  if (g.forced) g.coach.conf = cl(g.coach.conf - .6);
  weekFin(g);
  const d = DIV[g.div];
  if (g.price > d.ref * 1.4) g.supp = cl(g.supp - .6);
  if (g.cash < 0) g.actio = cl(g.actio - .8);
  g.media += (50 - g.media) * .03;
  g.proj.forEach(p => p.w--);
  g.proj.filter(p => p.w <= 0).forEach(p => applyProj(g, p));
  g.proj = g.proj.filter(p => p.w > 0);
  if (!licOK(g, g.div)) g.supp = cl(g.supp - .3);
  g.scouts.forEach(s => {
    if (!s.reg) return;
    s.wk++;
    if (s.wk >= 4) {
      s.wk = 0;
      if (g.short.length < 12) {
        const x = scoutFind(g, s, db);
        if (x) { g.short.unshift(x); log(g, `Rapport de ${s.n} (${REG[s.reg].n}) : ${x.p.n}, ${POS[x.p.pos].toLowerCase()}, ${x.p.age} ans.`); }
      }
    }
  });
  g.short.forEach(x => x.wk++);
  g.short = g.short.filter(x => x.wk <= 20);
  const l = g.last!;
  log(g, `${l.label} : ${l.home ? g.club.name + ' ' + l.us + '-' + l.th + ' ' + l.opp : l.opp + ' ' + l.th + '-' + l.us + ' ' + g.club.name}${l.att ? ' (' + (l.att as number).toLocaleString('fr-FR') + ' spectateurs)' : ''}`);
}

/** Trêve internationale : nos internationaux s'usent (et se blessent parfois), les autres se reposent */
export function intlBreak(g: GameState): void {
  const c = g.sq.filter(p => intl(p) && !p.inj);
  c.forEach(p => { p.fit = cl(p.fit! - 12, 30, 100); p.mor = cl(p.mor! + 2); if (random() < .04) injure(g, p, 1, 5); });
  g.last = null;
  g.sq.forEach(p => { if (p.inj! > 0) p.inj = Math.max(0, p.inj! - 1); });
  log(g, c.length ? `Trêve : ${c.length} joueur${c.length > 1 ? 's' : ''} en sélection (${c.slice(0, 4).map(p => short(p.n)).join(', ')}${c.length > 4 ? '…' : ''}).` : 'Trêve : repos pour tout le monde.');
}

/**
 * Tour de Coupe de France k : amateur jusqu'au 8e tour (à l'extérieur), puis tirage dans une division
 * (jamais à domicile contre un club de deux divisions de moins), finale au Stade de France ; prime à chaque tour,
 * la victoire finale qualifie pour la Ligue Europa.
 */
export function playCup(g: GameState, e: { k: number }): void {
  if (!cupMine(g, e)) { g.last = null; return; }
  const k = e.k, lvl = k < 4 ? 'am' : pick<string | number>(k < 6 ? ['am', 'am', 0, 1, 2] : [0, 1, 2, 2, 1]);
  let opp: string, oppS: number, home = random() < .5;
  if (lvl === 'am') {
    opp = pick(['AS', 'US', 'FC', 'ES', 'JA', 'SC']) + ' ' + pick(TOWNS) + ' (' + pick(['N1', 'N2', 'R1']) + ')';
    oppS = R(40, 52); home = false;
  } else {
    const pool = g.L[lvl as number].filter(x => x !== 'ME');
    const id = pick(pool); opp = id; oppS = g.clubs[id].s;
    if ((lvl as number) < g.div - 1) home = false;
  }
  const neutral = k === 9;
  const r = ourMatch(g, opp, oppS, neutral ? false : home, 'C', `Coupe de France · ${CUPR[k]}`);
  if (neutral) g.last!.label += ' (Stade de France)';
  let won = r.us > r.th;
  if (r.us === r.th) { won = pens(str(g), oppS); g.last!.tab = won ? 'Qualifié aux tirs au but' : 'Éliminé aux tirs au but'; }
  g.cup!.hist.push({ k, opp: clubName(g, opp) || opp, us: r.us, th: r.th, won });
  if (won) {
    const pz = CUPP[k];
    g.cash += pz;
    if (k === 9) {
      g.cups++; g.cup!.alive = false;
      celebrate(g, 'Vainqueur de la Coupe de France', 'cup', 'Le Stade de France chavire. La coupe repart à la maison.');
      g.media = cl(g.media + 10); g.supp = cl(g.supp + 10);
      if (g.euNext !== 'LDC') g.euNext = 'LE';
      log(g, `VICTOIRE EN COUPE DE FRANCE ! Prime de ${money(pz)} et ticket pour la Ligue Europa.`);
    } else log(g, `Coupe de France : qualifié (${CUPR[k]}), prime de ${money(pz)}.`);
  } else {
    g.cup!.alive = false;
    log(g, `Coupe de France : éliminé en ${CUPR[k].toLowerCase()} par ${clubName(g, opp) || opp}.`);
    g.supp = cl(g.supp - 2);
  }
}

/**
 * Journée européenne : phase de ligue (points et primes ; qualification directe en 8es à 60 % des points,
 * barrages à 35 %), puis tours à élimination en aller-retour (finale sur un match), adversaires de plus en plus forts.
 */
export function playEu(g: GameState, e: { k: string; md?: number }): void {
  if (!euMine(g, e)) { g.last = null; return; }
  const eu = g.eu!, C = EUP[eu.comp] as Record<string, any>;
  const mk = () => ({ n: pick(EUC), s: R(C.s[0], C.s[1]) });
  if (e.k === 'lp') {
    const o = mk(), home = e.md! % 2 === 0;
    const r = ourMatch(g, o.n, o.s, home, 'E', `${C.n} · J${e.md! + 1}`);
    eu.md++; eu.pts += r.rs > 0 ? 3 : r.rs === 0 ? 1 : 0;
    g.cash += r.rs > 0 ? C.w : r.rs === 0 ? C.d : 0;
    eu.hist.push({ opp: o.n, us: r.us, th: r.th, home });
    if (eu.md >= C.md) {
      const p = eu.pts, ratio = p / (C.md * 3);
      if (ratio >= .6) { eu.stage = 'r16'; g.cash += C.r16; log(g, `${C.n} : qualification directe en 8es de finale (${p} pts), prime de ${money(C.r16)}.`); }
      else if (ratio >= .35) { eu.stage = 'po'; g.cash += C.po; log(g, `${C.n} : barrages (${p} pts).`); }
      else { eu.alive = false; log(g, `${C.n} : éliminé en phase de ligue (${p} pts).`); }
    }
  } else {
    const o = mk();
    o.s += ({ po: 0, r16: 2, qf: 4, sf: 5, f: 6 } as Record<string, number>)[e.k];
    const lbl = EUKO.find(x => x[0] === e.k)![2];
    let a: number, b: number;
    if (e.k === 'f') { const r = ourMatch(g, o.n, o.s, false, 'E', `${C.n} · Finale`); a = r.us; b = r.th; }
    else {
      const r1 = ourMatch(g, o.n, o.s, false, 'E', `${C.n} · ${lbl} aller`), r2 = ourMatch(g, o.n, o.s, true, 'E', `${C.n} · ${lbl} retour`);
      a = r1.us + r2.us; b = r1.th + r2.th; g.last!.agg = `Cumul : ${a}-${b}`;
    }
    let won = a > b;
    if (a === b) { won = pens(str(g), o.s); g.last!.tab = won ? 'Qualifié aux tirs au but' : 'Éliminé aux tirs au but'; }
    eu.hist.push({ opp: o.n, us: a, th: b, k: lbl, won });
    const order = ['po', 'r16', 'qf', 'sf', 'f'], nx = order[order.indexOf(e.k) + 1];
    if (won) {
      if (e.k === 'f') {
        g.cash += C.win; eu.alive = false;
        celebrate(g, `Vainqueur de la ${C.n}`, 'eu', 'Une nuit européenne historique. Le club entre dans la légende.');
        g.titlesEu = (g.titlesEu || 0) + 1; g.media = cl(g.media + 20);
        log(g, `VICTOIRE EN ${C.n.toUpperCase()} ! Prime de ${money(C.win)}.`);
      } else {
        eu.stage = nx; const pz = C[nx === 'f' ? 'f' : nx]; g.cash += pz;
        log(g, `${C.n} : qualifié (${lbl}), prime de ${money(pz)}.`);
      }
    } else { eu.alive = false; log(g, `${C.n} : éliminé (${lbl}) par ${o.n}.`); }
  }
}
