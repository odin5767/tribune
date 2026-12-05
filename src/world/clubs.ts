// Création des clubs IA. Portage fidèle de core.js (usedNames, newName, genClub), même ordre de tirages.
import type { Club, DivIndex, Formation, GameState, StyleKey } from '../types.ts';
import { DIV, FORMATIONS, PRE, STYLES, TOWNS } from '../data/football.ts';
import { pick, R, RI, uid } from '../util/random.ts';
import { genSquad } from './players.ts';
import { chooseForm, clubStr } from './lineup.ts';

/** Noms déjà pris : notre club et tous les clubs du monde */
export const usedNames = (g: GameState): Set<string> => new Set([g.club.name, ...Object.values(g.clubs).map(c => c.n)]);

/** Un nom de club libre (« AS Valmont »), 200 essais au plus */
export function newName(g: GameState): string {
  const u = usedNames(g);
  for (let i = 0; i < 200; i++) { const n = pick(PRE) + ' ' + pick(TOWNS); if (!u.has(n)) return n; }
  return 'FC ' + uid();
}

/**
 * Un club IA de la division div. t (0 à 1) : rang du club dans la division (niveau et budget, échelle logarithmique).
 * g peut être null pendant la création du monde (difficulté normale).
 */
export function genClub(g: GameState | null, div: DivIndex, name?: string | null, t?: number | null): Club {
  const d = DIV[div];
  t = t ?? R(0, 1);
  const lvl = d.opp[0] + t * (d.opp[1] - d.opp[0]) - 3 + ((g && g.diff != null ? g.diff : 1) - 1) * 2;
  const c: Club = {
    id: uid(),
    n: name || newName(g!),
    div,
    bud: Math.round(Math.exp(Math.log(d.bud[0]) + t * (Math.log(d.bud[1]) - Math.log(d.bud[0]))) / 1e5) * 1e5,
    tac: RI(40, 80),
    sq: genSquad(lvl),
  } as Club;
  c.sty = pick(STYLES) as StyleKey;
  c.f = (chooseForm(c.sq, c.tac, c.sty) || pick(FORMATIONS)) as Formation;
  c.s = clubStr(c);
  return c;
}
