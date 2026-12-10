// Vie de notre club : journal, arrivée d'un joueur, académie, départs, records, trophées.
// Portage fidèle de core.js (esc, fmtDs, log, clubName, own, genKid, celebrate, leaveClub, setRec, acadCap).
import type { Formation, GameState, Kid, Line, Player, StyleKey, XISlot } from '../types.ts';
import { COACH_STY, FS, NATP, STYLES } from '../data/football.ts';
import { cl, pick, R, random, RI, uid } from '../util/random.ts';
import { genOff, pickRole, pname } from './players.ts';
import { avgE, bestXI, chooseForm, chooseSty } from './lineup.ts';
import { formB } from '../economy/finances.ts';
import { lv } from '../economy/stadium.ts';

/** Échappe un texte avant de l'insérer dans du HTML */
export const esc = (s: unknown): string =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Date courte : « 12 sept. » */
const DS = new Map<number | string, string>();   // mise en forme coûteuse, peu de dates différentes
const DSF = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });   // = toLocaleDateString('fr-FR', …)
export const fmtDs = (t: number | string): string => {
  let s = DS.get(t);
  if (s === undefined) DS.set(t, s = DSF.format(new Date(t)));
  return s;
};

/** Ajoute une ligne datée au journal du club (« Été » hors calendrier), 80 lignes au plus */
export function log(g: GameState, t: string): void {
  g.log.unshift(`${g.cal && g.cal[g.ci!] ? fmtDs(g.cal[Math.min(g.ci!, g.cal.length - 1)].d) : 'Été'} — ${t}`);
  g.log.length = Math.min(g.log.length, 80);
}

/** Nom d'un club (« ME » = notre club ; l'identifiant s'il a disparu) */
export const clubName = (g: GameState, id: string): string =>
  id === 'ME' ? g.club.name : g.clubs[id] ? g.clubs[id].n : g.gone && g.gone[id] ? g.gone[id].n : id;

/** Prépare un joueur qui rejoint notre club : statistiques de saison à zéro, forme, moral, historiques */
export function own(g: GameState | null, p: Player): Player {
  p.y1 = p.y1 || (g ? g.year : 2026);
  Object.assign(p, {
    inj: p.inj || 0, g: 0, mj: 0, pd: 0, nt: 0, cj: 0, cr: 0, sus: 0, fit: p.fit ?? 95, mor: p.mor ?? 62,
    ln: p.ln || [], sh: p.sh || [], ih: p.ih || [], h: p.h || [[g!.season, p.r]], fr: 0, tl: 0,
  });
  return p;
}

/** Un enfant de l'académie (5 % de pépites, potentiel meilleur avec un bon centre de formation) */
export function genKid(g: GameState, age: number): Kid {
  const gem = random() < .05, pot = Math.round(cl(44 + g.form * 4 + R(0, 18) + (gem ? 14 : 0), 35, 92));
  const k = { id: uid(), n: pname(), pos: pick<Line>(['G', 'D', 'D', 'M', 'M', 'A', 'A']), age, pot, off: R(0, 1), nat: pick(NATP.slice(0, 9)) } as Kid;
  k.r = Math.round(cl(pot - (17 - age) * R(4, 6) - R(2, 8), 12, pot));
  return k;
}

/** Places à l'académie selon le centre de formation */
export const acadCap = (g: GameState): number => 6 + g.form * 3;

/** Trophée gagné : célébration à afficher et vitrine du club */
export function celebrate(g: GameState, t: string, ic: string, txt: string): void {
  (g.celeb = g.celeb || []).push({ t, ic, txt, y: `${g.year}-${g.year + 1}` });
  (g.troph = g.troph || []).push({ t, ic, y: `${g.year}-${g.year + 1}` });
}

/** Un joueur quitte le club : il entre dans l'histoire du club (et au panthéon après 80 matchs ou 30 buts) */
export function leaveClub(g: GameState, p: Player, why: string): void {
  g.alltime = g.alltime || {};
  g.legends = g.legends || [];
  const t = { n: p.n, pos: p.pos, tm: p.tm || 0, tg: p.tg || 0, y1: p.y1 || g.year, y2: g.year, why };
  if (t.tm >= 1) g.alltime[p.id] = t;
  if ((t.tm >= 80 || t.tg >= 30) && !g.legends.some(l => l.id === p.id)) {
    g.legends.push({ id: p.id, ...t });
    log(g, `${p.n} entre au panthéon du club (${t.tm} matchs, ${t.tg} buts).`);
  }
  delete p.k;
}

/** Record du club : gardé s'il bat le précédent */
export function setRec(g: GameState, k: string, v: number, txt: string): void {
  g.rec = g.rec || {};
  if (!g.rec[k] || v > g.rec[k].v) g.rec[k] = { v, txt };
}

// ---- Force de notre club (core.js : xi, xiAvg, str) ----
/** Notre onze : système de l'entraîneur, forme et moral comptés, joueur imposé par le président */
export const xi = (g: GameState): XISlot[] => bestXI(g.sq, g.coach.f!, true, g.forced ?? null);
/** Note moyenne de notre onze */
export const xiAvg = (g: GameState): number => avgE(xi(g));
/** Force de notre club en match : onze, tactique de l'entraîneur, entraînement, moral, forme récente, vidéo */
export const str = (g: GameState): number =>
  xiAvg(g) + (g.coach.tac - 50) * .1 + g.train * 1.2 + g.morale * .6 + formB(g) + .6 * lv(g, 'vid');

/** Note du moins bon titulaire de la ligne pos (0 si la ligne est vide) */
export const worstStarter = (g: GameState, pos: Line): number => {
  const l = xi(g).filter(x => x.pos === pos);
  return l.length ? Math.min(...l.map(x => x.e)) : 0;
};

/** Joueur appelé en sélection pendant les trêves (70 de note, ou 63 pour un étranger) */
export const intl = (p: Player): boolean => p.r >= 70 || (!!p.nat && !/france/i.test(p.nat) && p.r >= 63);

/** L'entraîneur choisit son style (selon son profil), son système et le style réellement appliqué */
export function setForm(g: GameState): void {
  const c = g.coach;
  if (!c.sty) c.sty = pick(COACH_STY[c.st] || STYLES) as StyleKey;
  if (!FS[c.pref as Formation]) c.pref = '4-4-2';
  c.f = (chooseForm(g.sq, c.tac, c.sty) || c.pref) as Formation;
  c.ps = chooseSty(g.sq, c.f, c.tac, c.sty);
}

/** Style de jeu appliqué par notre entraîneur */
export const cSty = (g: GameState): StyleKey => {
  const c = g.coach;
  if (!c.sty) setForm(g);
  return (c.ps || c.sty)!;
};

// ---- Aides des dossiers du président (core.js : curD, win, top, S, xiIds, kidRange, signKid) ----

/** Date du jour du calendrier */
export const curD = (g: GameState) => g.cal![Math.min(g.ci!, g.cal!.length - 1)].d;
/** Mercato ouvert : août et le 1er septembre, janvier et les 1er-2 février (toujours ouvert sans calendrier) */
export const win = (g: GameState): boolean => {
  if (!g.cal) return true;
  const d = new Date(curD(g)), m = d.getMonth(), day = d.getDate();
  return (m === 7) || (m === 8 && day <= 1) || (m === 0) || (m === 1 && day <= 2);
};
/** Nos n meilleurs joueurs (hors prêtés) */
export const top = (g: GameState, n: number): Player[] => [...g.sq].filter(p => !p.loan).sort((a, b) => b.r - a.r).slice(0, n);
/** Un de nos joueurs, par identifiant */
export const S = (g: GameState, id: string): Player | undefined => g.sq.find(p => p.id === id);
/** Identifiants de notre onze */
export const xiIds = (g: GameState): Set<string> => new Set(xi(g).filter(x => x.p).map(x => x.p!.id));
/** Fourchette du talent estimé d'un jeune (plus large s'il est jeune) */
export const kidRange = (k: Kid): [number, number] => {
  const w = Math.max(2, (16 - k.age) * 3 + 2), lo = Math.round(k.pot - w * k.off);
  return [lo, lo + w];
};
/** Un jeune de l'académie signe son premier contrat pro (3 ans, 25 k€) */
export function signKid(g: GameState, k: Kid): void {
  g.acad = g.acad.filter(x => x !== k);
  if (!k.ro) k.ro = pickRole(k.pos);
  const p = { id: k.id, n: k.n, pos: k.pos, r: k.r, age: k.age, pot: k.pot, pe: k.pot + RI(-3, 3), ct: 3, w: 25e3, nat: k.nat, ro: k.ro, o: genOff(k.pos, k.ro), aca: 1 } as Player;
  own(g, p); g.sq.push(p);
  log(g, `${k.n} (${k.age} ans) signe son premier contrat pro.`);
}
