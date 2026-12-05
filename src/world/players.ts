// Joueurs : postes, attributs, valeur, salaire, création. Portage fidèle de src/legacy/core.js
// (même ordre des tirages au hasard, vérifié par tests/unit/players.test.ts).
import type { AttrKey, DivIndex, Line, Player, Role } from '../types.ts';
import { AK, AP, AW, FN, LN, LVL, NATP, NEAR, RO_MIX, RO_OFF, ROLES } from '../data/football.ts';
import { R, RI, cl, hsh, pick, random, srng, uid } from '../util/random.ts';

export const pname = (): string => pick(FN) + ' ' + pick(LN);
/** Nom sans le prénom (« Lucas Diallo » → « Diallo ») */
export const short = (n: string): string => n.split(' ').slice(1).join(' ') || n;

/** Tire un poste au hasard dans une ligne, selon les proportions de RO_MIX */
export function pickRole(pos: Line): Role {
  let q = random();
  for (const [r, w] of RO_MIX[pos]) {
    q -= w;
    if (q <= 0) return r;
  }
  return RO_MIX[pos][0][0];
}

/** Postes voisins d'un poste, du plus proche au plus lointain */
const nearSorted = (r: Role): [Role, number][] =>
  (Object.entries(NEAR[r] ?? {}) as [Role, number][]).sort((a, b) => b[1] - a[1]);

/**
 * Poste naturel du joueur. Pour un joueur d'une ancienne sauvegarde (sans poste), il est déduit
 * de ses attributs de façon stable (graine = identifiant) et enregistré dans p.ro (et parfois p.r2).
 */
export function rl(p: Player): Role {
  if (!p.ro || !ROLES[p.ro] || ROLES[p.ro][0] !== p.pos) {
    if (p.pos === 'G') p.ro = 'GB';
    else {
      const o = p.o || [0, 0, 0, 0, 0, 0], rg = srng(hsh(String(p.id) + 'ro'));
      let b: Role | null = null, bv = -1e9;
      const mx = Math.max(...RO_MIX[p.pos].map(x => x[1]));
      RO_MIX[p.pos].forEach(([r, w]) => {
        const t = RO_OFF[r];
        const v = o.reduce((a, x, i) => a + (x - AP[p.pos][i]) * t[i], 0) + 40 * Math.log(w / mx) + (rg() - .5) * 30;
        if (v > bv) { bv = v; b = r; }
      });
      p.ro = b!;
      if (rg() < .35) p.r2 = nearSorted(b!)[rg() < .6 ? 0 : 1][0];
    }
  }
  return p.ro!;
}
export const roleName = (p: Player): string => ROLES[rl(p)][1];

/** Adéquation du joueur à un poste : 1 naturel, 0,95 secondaire, ~0,75-0,9 voisin, 0,62 même ligne, 0,45 sinon */
export function fit(p: Player, s: Role): number {
  const r = rl(p);
  if (r === s) return 1;
  if (p.r2 === s) return .95;
  if (r === 'GB' || s === 'GB') return .15;
  return NEAR[r]?.[s] || (ROLES[r][0] === ROLES[s][0] ? .62 : .45);
}

/** Écarts d'attributs autour de la note, centrés pour que la moyenne pondérée retombe sur la note */
export function genOff(pos: Line, ro?: Role): number[] {
  const w = AW[pos];
  const o = AP[pos].map((x, i) => x + R(-6, 6) + (ro ? RO_OFF[ro][i] : 0));
  const ws = o.reduce((a, x, i) => a + x * w[i], 0);
  return o.map(x => Math.round(x - ws));
}

export const akeys = (p: Player): AttrKey[] => (p.pos === 'G' ? AK.G : AK.O);
/** Les 6 attributs du joueur [clé, valeur 10-99] */
export function attrs(p: Player): [AttrKey, number][] {
  if (!p.o) p.o = genOff(p.pos);
  const o = p.o;
  return akeys(p).map((k, i) => [k, Math.round(cl(p.r + o[i], 10, 99))]);
}
/**
 * Valeur d'un attribut (la note générale si le joueur ne l'a pas, ex. TIR pour un gardien).
 * Ne calcule que l'attribut demandé (appelée des millions de fois). Les attributs manquants sont
 * générés d'abord, comme dans attrs(), pour garder le même ordre des tirages au hasard.
 */
export const atv = (p: Player, k: AttrKey): number => {
  if (!p.o) p.o = genOff(p.pos);
  const i = akeys(p).indexOf(k);
  return i < 0 ? p.r : Math.round(cl(p.r + p.o[i], 10, 99));
};

export const baseVal = (p: Player): number =>
  6e5 * Math.pow(1.205, p.r - 60) * (p.age < 23 ? 1.4 : p.age > 32 ? .4 : p.age > 29 ? .7 : 1) * (1 + Math.max(0, p.pot - p.r) * .03);
/** Valeur marchande (€), 0 pour un joueur prêté */
export const val = (p: Player): number => (p.loan ? 0 : Math.round(baseVal(p) * (p.vm || 1) / 1e3) * 1e3);
/** Salaire annuel de marché (€), minimum 25 k€ */
export const wageOf = (p: Player): number => Math.max(25e3, Math.round(5e4 * Math.pow(baseVal(p) / 1.63e5, .73) / 1e3) * 1e3);

/** Crée un joueur */
export function mkP(pos: Line, r: number, age: number, pot: number, nat?: string | null, ro?: Role | null): Player {
  r = Math.round(cl(r, 30, 95));
  const p: Player = { id: uid(), n: pname(), pos, r, age, pot: Math.round(cl(Math.max(r, pot), 30, 95)), ct: RI(1, 4), nat: nat || pick(NATP), w: 0 };
  p.pe = p.pot + RI(-3, 3);
  p.ro = ro && ROLES[ro][0] === pos ? ro : pickRole(pos);
  p.o = genOff(pos, p.ro);
  if (pos !== 'G' && random() < .35) p.r2 = nearSorted(p.ro)[RI(0, 1)][0];
  p.w = wageOf(p);
  return p;
}

/** Joueur au hasard du niveau d'une division (young : 17-20 ans, plus faible mais à potentiel) */
export function genPlayer(div: DivIndex, pos?: Line | null, young?: boolean): Player {
  pos = pos || pick<Line>(['G', 'D', 'D', 'D', 'M', 'M', 'M', 'A', 'A']);
  const age = young ? RI(17, 20) : RI(21, 33);
  const r = LVL[div] + R(-6, 6) - (young ? 7 : 0);
  return mkP(pos, r, age, age < 24 ? r + RI(3, 14) : r);
}

/** Effectif complet de 24 joueurs autour d'un niveau (poste, nombre, dont titulaires) */
export function genSquad(lvl: number, young?: boolean | number): Player[] {
  const out: Player[] = [];
  const SQ: [Role, number, number][] = [['GB', 3, 1], ['DC', 4, 2], ['DG', 2, 1], ['DD', 2, 1], ['MDC', 2, 1], ['MC', 3, 2], ['MOC', 1, 1], ['MG', 1, 1], ['MD', 1, 1], ['BU', 2, 1], ['AG', 1, 1], ['AD', 1, 1], [pick<Role>(['BU', 'AG', 'AD', 'MOC']), 1, 0]];
  SQ.forEach(([ro, n, st]) => {
    for (let i = 0; i < n; i++) {
      const y = random() < (young ? .5 : .2), age = y ? RI(18, 21) : RI(22, 33);
      const r = lvl + R(-4, 4) + (i < st ? 3 : -3) - (y ? 3 : 0);
      out.push(mkP(ROLES[ro][0], r, age, age < 24 ? r + RI(3, 12) + (young ? 6 : 0) : r, null, ro));
    }
  });
  return out;
}
