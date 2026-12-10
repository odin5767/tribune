// Création d'une partie et du monde, calendrier et début de chaque saison, migration des anciennes sauvegardes.
// Portage fidèle de core.js (buildWorld, buildCal, newGame, startSeason, migrate), même ordre de tirages au hasard.
// L'original lit le paramétrage (setup) et la base de vrais joueurs (DB) dans des variables globales :
// ici, ils sont passés en paramètre. La lecture du fichier CSV (buildDB) reste dans l'interface.
import type { CalEntry, Club, DivIndex, GameState, Line, Player } from '../types.ts';
import { DIV, LVL, STYLES } from '../data/football.ts';
import { COLS, CUPAT, EUAT, EUKO, EUP, PROF } from '../data/economy.ts';
import { pick, RI, random, shuffle, uid } from '../util/random.ts';
import { money } from '../economy/finances.ts';
import { spInit, spSeason } from '../economy/sponsors.ts';
import { infInit } from '../economy/stadium.ts';
import { npcInit } from '../events/npc.ts';
import { publicVille, VILLES, voisine } from '../world/villes.ts';
import { grpInit } from '../events/supporters.ts';
import { genPlayer, genSquad, mkP, rl } from '../world/players.ts';
import { chooseForm, clubStr } from '../world/lineup.ts';
import { genClub } from '../world/clubs.ts';
import { genKid, log, own, setForm } from '../world/ourclub.ts';
import { genCoach } from '../world/coach.ts';
import { aiWindow } from '../world/transfers.ts';
import { dbToP, refreshMarket, type Db } from '../world/market.ts';
import { rr } from './fastmatch.ts';

/** Paramétrage d'une nouvelle partie (écran de création) */
export interface Setup {
  /** Profil de départ (PROF), couleurs (COLS) */
  p: number; c: number;
  name: string; city: string;
  /** Vraie ville choisie (VILLES, src/world/villes.ts) ; absente ou null : ville inventée, sans effet */
  v?: number | null;
  /** Blason */ cr: Record<string, number>;
  motto: string;
  /** Difficulté (1 = normale) */ diff?: number;
  /** Utiliser la base de vrais joueurs, et y prendre ce club (rc) */
  use?: boolean; rc?: string;
  /** Championnats de la base choisis pour Ligue 3, Ligue 2 et Ligue 1 (fichier CSV en cours d'import) */
  m0?: string; m1?: string; m2?: string;
}
/** Paramétrage par défaut de l'original */
export const DEFAULT_SETUP: Setup = { p: 0, c: 0, name: 'FC Valcourt', city: 'Valcourt', use: true, cr: { sh: 0, pat: 1, sym: 0, jp: 1 }, motto: '' };

/**
 * Le monde : 18 clubs par division (notre club compris dans la sienne). Avec la base, les vrais clubs de chaque
 * championnat (14 joueurs au moins ; rc, le club que l'on reprend, en premier), complétés par des clubs inventés.
 * Et 25 joueurs libres.
 */
export function buildWorld(g: GameState, db: Db | null = null, rc = ''): void {
  g.clubs = {}; g.L = [[], [], []]; g.free = [];
  for (let d = 0; d < 3; d++) {
    const lg = g.useDb && db ? db.map[d] : '';
    let real: [string, Db['pl']][] = [];
    if (lg) {
      const by: Record<string, Db['pl']> = {};
      db!.pl.forEach(x => { if (x[2] === lg) (by[x[1]] = by[x[1]] || []).push(x); });
      real = Object.entries(by).filter(([, a]) => a.length >= 14);
      if (rc) real.sort((a, b) => +(b[0] === rc) - +(a[0] === rc));
      // notre division : 17 vrais clubs au plus, plus le nôtre (le club repris, déjà notre club, n'y figure pas)
      real = real.filter(([n]) => !(n === rc && d === g.div)).slice(0, d === g.div ? 17 : 18);
    }
    real.forEach(([n, a]) => {
      if (n === rc && d === g.div) return;
      const c = { id: uid(), n, div: d, tac: RI(40, 80), sq: a.map(dbToP) } as Club;
      c.s = 0; c.sty = pick(STYLES);
      c.f = chooseForm(c.sq, c.tac, c.sty) || '4-4-2';
      c.s = clubStr(c);
      const ws = c.sq.reduce((s, p) => s + p.w, 0);
      c.bud = Math.round(Math.max(DIV[d].bud[0], ws * 1.7) / 1e5) * 1e5;
      g.clubs[c.id] = c; g.L[d].push(c.id);
    });
    const need = 18 - (d === g.div ? 1 : 0) - g.L[d].length;
    for (let i = 0; i < need; i++) { const c = genClub(g, d as DivIndex); g.clubs[c.id] = c; g.L[d].push(c.id); }
    if (d === g.div) g.L[d].push('ME');
  }
  for (let i = 0; i < 25; i++) g.free.push(genPlayer(RI(0, 2) as DivIndex, null, random() < .2));
}

/**
 * Calendrier de la saison Y : 34 journées le samedi à partir d'août (trêves internationales aux dates fixes),
 * tours de coupe en semaine (finale le samedi suivant), Europe le mardi ou mercredi, puis 4 tours de play-offs
 * et la fin de saison.
 */
export function buildCal(Y: number): CalEntry[] {
  const cal: CalEntry[] = [], d = new Date(Y, 7, 7);
  while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
  const brk = [[8, 3, 10], [9, 8, 14], [10, 12, 18], [11, 20, 31], [0, 1, 3], [2, 19, 26]];
  let lr = 0;
  while (lr < 34) {
    const m = d.getMonth(), day = d.getDate();
    if (brk.some(([bm, a, b]) => m === bm && day >= a && day <= b)) cal.push({ t: 'I', d: +d });
    else {
      cal.push({ t: 'L', d: +d, r: lr }); lr++;
      const mid = +d + 4 * 864e5;
      const ci = CUPAT.indexOf(lr);
      if (ci >= 0) cal.push({ t: 'C', d: ci === 9 ? +d + 7 * 864e5 : mid, k: ci });
      const ei = EUAT.indexOf(lr);
      if (ei >= 0) cal.push({ t: 'E', d: mid + 864e5 * (ci >= 0 ? -1 : 0) - 864e5, k: 'lp', md: ei });
      const ko = EUKO.find(x => x[1] === lr);
      if (ko) cal.push({ t: 'E', d: mid - 864e5, k: ko[0] });
    }
    d.setDate(d.getDate() + 7);
  }
  cal.sort((a, b) => (a.d as number) - (b.d as number));
  const l = cal[cal.length - 1].d as number;
  [[1, 4], [2, 8], [3, 12], [4, 15]].forEach(([k, o]) => cal.push({ t: 'P', k, d: l + o * 864e5 }));
  cal.push({ t: 'END', d: l + 18 * 864e5 });
  return cal;
}

/**
 * Nouvelle partie : notre club (profil, couleurs, effectif inventé ou réel), le monde, l'académie, le rival,
 * puis la première saison. Avec la base, reprendre un vrai club (setup.rc) place la partie dans sa division.
 */
export function newGame(setup: Setup = DEFAULT_SETUP, db: Db | null = null): GameState {
  const p = PROF[setup.p];
  const useDb = !!(db && setup.use), rc = useDb && setup.rc ? setup.rc : '';
  let div = 0;
  if (rc) { const lg = (db!.pl.find(x => x[1] === rc) || [])[2]; div = [0, 1, 2].find(i => db!.map[i] === lg) ?? 0; }
  const m = DIV[div].dm;
  const g = {
    club: { name: rc || setup.name.trim() || 'FC Valcourt', city: setup.city.trim() || 'Valcourt', c1: COLS[setup.c][0], c2: COLS[setup.c][1], cr: { ...setup.cr }, motto: setup.motto },
    season: 1, div, cash: p.cash * m, debt: p.debt * (m > 1 ? m * .5 : 1), cap: Math.max(p.cap, [0, 15000, 28000][div]), supp: p.supp, media: p.media, actio: p.actio,
    form: p.form, train: p.train, price: DIV[div].ref, vol: p.vol,
    v: 4, opt: { live: true }, fin: [], diff: setup.diff ?? 1, tuto: 1, loges: 0, morale: 0, proj: [], log: [], news: [], pending: [], hist: [], titles: 0, cups: 0,
    modal: null, over: null, useDb, dues: [], recv: [], dncg: null, med: { doc: 0, kine: 0 }, scouts: [], short: [], acad: [], eu: null, euNext: null,
  } as unknown as GameState;
  g.coach = genCoach(div);
  if (rc) { g.sq = db!.pl.filter(x => x[1] === rc).map(dbToP); while (g.sq.length < 20) g.sq.push(genPlayer(div as DivIndex, pick<Line>(['D', 'M', 'A']))); }
  else g.sq = genSquad(p.base, p.young);
  g.sq.forEach(x => own(g, x));
  buildWorld(g, db, rc);
  for (let i = 0; i < 4 + g.form * 2; i++) g.acad.push(genKid(g, RI(10, 16)));
  g.rival = pick(g.L[g.div].filter(x => x !== 'ME'));
  // vraie ville : public potentiel, région, et le rival porte le nom de la ville voisine (aucun tirage)
  const V = setup.v != null ? VILLES[setup.v] : undefined;
  if (V) {
    g.club.pub = publicVille(V); g.club.reg = V.r;
    const r = g.clubs[g.rival!];
    if (r && !useDb) r.n = r.n.split(' ')[0] + ' ' + voisine(setup.v!).n;
  }
  log(g, `Tu prends les commandes de ${g.club.name}. Le parking présidentiel est à toi.`);
  startSeason(g, db);
  return g;
}

/**
 * Début de saison : calendrier, ordre des clubs et matchs tirés, classements à zéro, coupe, Europe (prime de
 * participation), sponsors, rival, billet ajusté au niveau de la division, mercato d'été (clubs IA et offres),
 * jeunes de la réserve si l'effectif est trop court, entraîneur, échéances des transferts, choix de l'objectif.
 */
export function startSeason(g: GameState, db: Db | null = null): void {
  delete g.gone;   // clubs sortis du monde à la fin de la saison précédente (voir GameState.gone)
  const Y = 2025 + g.season;
  g.year = Y; g.cal = buildCal(Y); g.ci = 0; g.week = 0;
  // parties créées avant la correction de buildWorld : 19 clubs dans notre division, le plus faible s'en va
  g.L.forEach((a, d) => {
    while (a.length > 18) {
      const x = a.filter(id => id !== 'ME').sort((p, q) => g.clubs[p].s - g.clubs[q].s)[0];
      a.splice(a.indexOf(x), 1);
      log(g, `${g.clubs[x].n} quitte la ${DIV[d].n} : la division revient à 18 clubs.`);
      delete g.clubs[x];
    }
  });
  g.L.forEach(a => shuffle(a));
  g.fix = [0, 1, 2].map(() => rr(18));
  g.tab = [0, 1, 2].map(d => Object.fromEntries(g.L[d].map(id => [id, { P: 0, W: 0, D: 0, L: 0, F: 0, A: 0, pts: 0 }])));
  g.cup = { alive: true, hist: [] };
  g.eu = g.euNext ? { comp: g.euNext, pts: 0, md: 0, alive: true, hist: [], stage: 'lp' } : null;
  g.euNext = null;
  if (g.eu) { g.cash += EUP[g.eu.comp].st; log(g, `Qualifié en ${EUP[g.eu.comp].n} : prime de participation de ${money(EUP[g.eu.comp].st)}.`); }
  g.form5 = []; g.last = null; g.obj = null; g.cands = null; g.capRaise = 0; g.injN = 0; g.poRes = [];
  const d = DIV[g.div];
  if (!g.spons) spInit(g);
  else { const ended = spSeason(g); if (ended.length) log(g, `Fin de contrat sponsor : ${ended.join(', ')}. De nouvelles offres t’attendent.`); }
  g.sea = { rev: 0, exp: 0, tin: 0, tout: 0, att: [], cash: [g.cash] };
  if (!g.L[g.div].includes(g.rival!)) g.rival = pick(g.L[g.div].filter(x => x !== 'ME'));
  g.price = Math.max(5, Math.round(g.price * (d.ref / (g.lastRef || d.ref))));
  g.lastRef = d.ref;
  aiWindow(g); refreshMarket(g, db);
  const need = 17 - g.sq.length;
  if (need > 0) {
    for (let i = 0; i < need; i++) {
      const pos = (['G', 'D', 'D', 'M', 'M', 'A'] as Line[]).find(ps => g.sq.filter(p => p.pos === ps).length < ({ G: 2, D: 6, M: 6, A: 3 } as Record<Line, number>)[ps]) || 'M';
      const r = LVL[g.div] - RI(7, 11), p = mkP(pos, r, RI(18, 21), r + RI(4, 12));
      p.w = 25e3; p.ct = 1; p.aca = 1; p.from = 'réserve';
      own(g, p); g.sq.push(p);
    }
    log(g, `${need} joueur${need > 1 ? 's' : ''} de la réserve intègre${need > 1 ? 'nt' : ''} le groupe professionnel.`);
  }
  setForm(g);
  const due = g.dues.filter(x => x.s === g.season), rc = g.recv.filter(x => x.s === g.season);
  const dsum = due.reduce((a, x) => a + x.amt, 0), rsum = rc.reduce((a, x) => a + x.amt, 0);
  g.cash += rsum - dsum;
  g.dues = g.dues.filter(x => (x.s as number) > g.season); g.recv = g.recv.filter(x => (x.s as number) > g.season);
  if (dsum || rsum) log(g, `Échéances de transferts : ${money(rsum)} encaissés, ${money(dsum)} payés.`);
  g.modal = { k: 'obj' };
}

/**
 * Ce qui manque à une partie neuve ou ancienne et que l'ancien cadre de l'écran (shell, ui.js) créait au premier affichage :
 * sponsors, stade (4 tribunes), calendrier des play-offs joués journée par journée (sauvegardes d'avant : une seule date 'PO'),
 * personnages. L'interface l'appelle après newGame et au chargement, juste avant le premier affichage : mêmes tirages au hasard,
 * dans le même ordre. Ni newGame ni migrate ne l'appellent : le banc (Node) et les tests d'équivalence restent ceux de l'original.
 */
export function completer(g: GameState): GameState {
  if (!g.spons) spInit(g);
  if (!g.inf) infInit(g);
  const cal = g.cal!, pi = cal.findIndex(x => x.t === 'PO');
  if (pi >= 0 && g.ci! <= pi) {
    const l = (cal[pi].d as number) - 9 * 864e5;
    cal.splice(pi, 1, ...[[1, 4], [2, 8], [3, 12], [4, 15]].map(([k, o]) => ({ t: 'P', k, d: l + o * 864e5 }) as CalEntry), { t: 'END', d: l + 18 * 864e5 } as CalEntry);
  }
  if (!g.npc) npcInit(g);
  // offres des clubs IA pour nos joueurs (étape 5) : actives dans le jeu, nouvelles parties et anciennes sauvegardes. newGame ne
  // les active pas : le banc des empreintes et les tests d'équivalence jouent la partie de l'original
  const o = (g.opt ??= { live: true });
  if (o.offres == null) o.offres = true;
  // palmarès du football français (g.wh), tenu de la même façon
  if (o.hist == null) o.hist = true;
  // conférences de presse avant les gros matchs et après trois défaites (étape 6), même principe
  if (o.presse == null) o.presse = true;
  // assemblée générale des actionnaires en fin de saison (étape 6)
  if (o.ag == null) o.ag = true;
  // groupes de supporters (étape 6) : humeurs de départ d'après l'humeur générale
  if (o.grp == null) o.grp = true;
  if (o.grp && !g.grp) g.grp = grpInit(g);
  // dernier jour du mercato, heure par heure (étape 7)
  if (o.dl == null) o.dl = true;
  // résumé du dernier match en images (actions clés gardées dans g.last.ev)
  if (o.res == null) o.res = true;
  // trophées de fin de saison dans le bilan (joueur de la saison, équipe type de la division)
  if (o.troph == null) o.troph = true;
  // succès du président (onglet Histoire)
  if (o.succ == null) o.succ = true;
  return g;
}

/** Sauvegarde d'une version antérieure (v3) mise à niveau (v4) : options, bilans, saison, difficulté, tutoriel */
export function migrate(g: GameState | null): GameState | null {
  if (!g) return null;
  g.v = g.v || 3;
  if (g.v < 4) {
    g.opt = g.opt || { live: true }; g.fin = g.fin || [];
    g.sea = g.sea || { rev: 0, exp: 0, tin: 0, tout: 0, att: [], cash: [g.cash] };
    g.diff = g.diff ?? 1; g.tuto = g.tuto || 2; g.v = 4;
  }
  // Sauvegardes d'avant les styles de jeu : l'entraîneur reçoit son style au chargement, une seule fois. Avant, il le
  // recevait au premier affichage de l'Effectif ou de la Tactique (cSty) : un affichage tirait au hasard et modifiait la partie.
  if (g.coach && !g.coach.sty) setForm(g);
  // Sauvegardes d'avant les postes détaillés : poste de chaque joueur fixé au chargement (rl, sans hasard : tiré de son
  // identifiant et de ses attributs) au lieu de l'être au premier affichage. Sans effet sur un joueur qui a déjà son poste.
  // Pas les jeunes de l'académie : leur poste est fixé à leur signature.
  for (const p of [...(g.sq || []), ...Object.values(g.clubs || {}).flatMap(c => c.sq || []), ...(g.free || []), ...((g as any).abroad || [])]) if (p && p.pos) rl(p as Player);
  return g;
}
