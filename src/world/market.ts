// Offres du mercato pour notre club, et base de vrais joueurs importée par CSV (facultative).
// Portage fidèle de core.js (dbToP, mapRole, refreshMarket), même ordre de tirages au hasard.
import type { GameState, Line, Player, Role } from '../types.ts';
import { EUC, LVL, ROLES } from '../data/football.ts';
import { cl, pick, random, RI, shuffle, uid } from '../util/random.ts';
import { baseVal, genOff, genPlayer, wageOf } from './players.ts';
import { bestXI } from './lineup.ts';

/**
 * Ligne de la base importée : [nom, club, championnat, ligne, âge, note, potentiel, nationalité, attributs,
 * identifiant, valeur, salaire hebdomadaire, postes]
 */
export type DbRow = [string, string, string, Line, number, number, number | null, string | null, number[] | null, string | number, number, number, string | null];
/** Base importée : joueurs, et noms des trois championnats français (L3, L2, L1) */
export interface Db { pl: DbRow[]; map: string[] }

/** Poste de la base (GK, CB, LW…) vers nos postes (GB, DC, AG…) */
export function mapRole(t: unknown): Role | null {
  t = String(t || '').toUpperCase();
  return ({ GK: 'GB', GB: 'GB', CB: 'DC', SW: 'DC', DC: 'DC', LB: 'DG', LWB: 'DG', DG: 'DG', RB: 'DD', RWB: 'DD', DD: 'DD', CDM: 'MDC', DM: 'MDC', MDC: 'MDC', CM: 'MC', MC: 'MC', CAM: 'MOC', AM: 'MOC', MOC: 'MOC', LM: 'MG', MG: 'MG', RM: 'MD', MD: 'MD', LW: 'AG', LF: 'AG', AG: 'AG', RW: 'AD', RF: 'AD', AD: 'AD', ST: 'BU', CF: 'BU', BU: 'BU', AT: 'BU' } as Record<string, Role>)[t as string] || null;
}

/** Un vrai joueur de la base devient un joueur du jeu (valeur et salaire réels s'ils sont connus) */
export function dbToP(x: DbRow): Player {
  const [n, , , pos, age, r, pot, nat, at, id, ve, we, rs] = x;
  const p = { id: 'r' + id + '_' + uid().slice(0, 3), rid: id, n, pos, r, age, pot: Math.max(r, pot || r), ct: RI(1, 4), nat: nat || '—' } as Player;
  p.pe = p.pot + RI(-2, 2);
  p.o = at ? at.map(v => v - r) : genOff(pos);
  if (ve > 0) p.vm = cl(ve / baseVal(p), .2, 5);
  p.w = we > 0 ? Math.max(25e3, Math.round(we * 52 / 1e3) * 1e3) : wageOf(p);
  if (rs) {
    const q = String(rs).split(/[,\s/]+/).map(mapRole).filter(r => r && ROLES[r][0] === pos) as Role[];
    if (q[0]) p.ro = q[0];
    if (q[1] && q[1] !== q[0]) p.r2 = q[1];
  }
  return p;
}

/**
 * Nouvelles offres du marché (à chaque ouverture du mercato) : 8 remplaçants et 4 titulaires de clubs français
 * au niveau de notre division (±8, clubs de plus de 19 joueurs), et 4 joueurs étrangers (vrais si la base est utilisée).
 */
export function refreshMarket(g: GameState, db: Db | null = null): void {
  const L = LVL[g.div], out: { cid: string; id: string; key?: boolean }[] = [], all: { cid: string; id: string; key: boolean }[] = [];
  Object.values(g.clubs).forEach(c => {
    const ids = new Set(bestXI(c.sq, c.f!, false).filter(x => x.p).map(x => x.p!.id));
    c.sq.forEach(p => { if (Math.abs(p.r - L) <= 8 && !p.lo && c.sq.length > 19) all.push({ cid: c.id, id: p.id, key: ids.has(p.id) }); });
  });
  shuffle(all);
  out.push(...all.filter(x => !x.key).slice(0, 8), ...all.filter(x => x.key).slice(0, 4));
  g.abroad = [];
  const ab = db && g.useDb ? db.pl.filter(x => ![db.map[0], db.map[1], db.map[2]].includes(x[2]) && Math.abs(x[5] - L) <= 8) : [];
  for (let i = 0; i < 4; i++) {
    let p: Player;
    if (ab.length) { const x = ab.splice(Math.floor(random() * ab.length), 1)[0]; p = dbToP(x); p.club = x[1]; }
    else { p = genPlayer(g.div, null, random() < .4); p.nat = pick(['Belgique', 'Portugal', 'Suisse', 'Brésil', 'Sénégal', 'Croatie']); p.club = pick(EUC); }
    g.abroad.push(p);
    out.push({ cid: 'ABR', id: p.id });
  }
  g.market = out;
}
