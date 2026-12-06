// Vie de notre club : journal, arrivée d'un joueur, académie, départs, records, trophées.
// Portage fidèle de core.js (esc, fmtDs, log, clubName, own, genKid, celebrate, leaveClub, setRec, acadCap).
import type { GameState, Kid, Line, Player, XISlot } from '../types.ts';
import { NATP } from '../data/football.ts';
import { cl, pick, R, random, uid } from '../util/random.ts';
import { pname } from './players.ts';
import { avgE, bestXI } from './lineup.ts';
import { formB } from '../economy/finances.ts';
import { lv } from '../economy/stadium.ts';

/** Échappe un texte avant de l'insérer dans du HTML */
export const esc = (s: unknown): string =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Date courte : « 12 sept. » */
export const fmtDs = (t: number | string): string => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/** Ajoute une ligne datée au journal du club (« Été » hors calendrier), 80 lignes au plus */
export function log(g: GameState, t: string): void {
  g.log.unshift(`${g.cal && g.cal[g.ci!] ? fmtDs(g.cal[Math.min(g.ci!, g.cal.length - 1)].d) : 'Été'} — ${t}`);
  g.log.length = Math.min(g.log.length, 80);
}

/** Nom d'un club (« ME » = notre club ; l'identifiant s'il a disparu) */
export const clubName = (g: GameState, id: string): string =>
  id === 'ME' ? g.club.name : (g.clubs[id] ? g.clubs[id].n : id);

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
