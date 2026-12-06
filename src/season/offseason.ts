// Intersaison du monde : vieillissement, effectifs et budgets des clubs IA, montées et descentes.
// Portage fidèle de season.js (ageP, aiFill, aiRoll, worldMoves), même ordre de tirages au hasard.
import type { Club, DivIndex, GameState, Line, Player, Role } from '../types.ts';
import { DIV, LVL, ROLES } from '../data/football.ts';
import { cl, pick, R, random, RI } from '../util/random.ts';
import { mkP, rl } from '../world/players.ts';
import { clubStr } from '../world/lineup.ts';
import { genClub } from '../world/clubs.ts';
import { table } from './standings.ts';

/**
 * Un an de plus pour le joueur p. Jusqu'à 24 ans il progresse vers son potentiel (plus vite avec un entraîneur
 * qui fait jouer les jeunes, coachJ, et un bon centre d'entraînement, train) ; stable de 25 à 29 ans ; déclin ensuite.
 * ownC (notre club ou non) n'est pas utilisé, comme dans l'original. Renvoie la variation de note.
 */
export function ageP(p: Player, _ownC: number, coachJ: number, train: number): number {
  p.age++;
  const o = p.r;
  if (p.age <= 21) p.r = Math.min(p.pot, p.r + Math.round(RI(1, 4) + coachJ / 35 + train * .4));
  else if (p.age <= 24) p.r = Math.min(p.pot, p.r + Math.round(RI(0, 3) + coachJ / 60 + train * .3));
  else if (p.age <= 29) p.r += RI(-1, 1);
  else if (p.age <= 32) p.r -= RI(0, 2);
  else p.r -= RI(1, 4);
  p.pot = Math.max(p.pot, p.r);
  p.pe = p.pot + RI(-3, 3);
  return p.r - o;
}

/** Effectif type d'un club IA : nombre de joueurs voulus à chaque poste */
const TARGET: Record<Role, number> = { GB: 3, DC: 4, DG: 2, DD: 2, MDC: 2, MC: 3, MOC: 1, MG: 1, MD: 1, BU: 2, AG: 1, AD: 1 };

/** Complète l'effectif du club c jusqu'à n joueurs, en recrutant au poste le moins fourni (joueurs de 20 à 29 ans) */
export function aiFill(c: Club, n: number): void {
  while (c.sq.length < n) {
    const ro = (Object.keys(TARGET) as Role[]).sort((x, y) =>
      c.sq.filter(p => rl(p) === x).length / TARGET[x] - c.sq.filter(p => rl(p) === y).length / TARGET[y])[0];
    const lvl = Math.round(LVL[c.div] - 2 - R(0, 6) + (c.bt != null ? (c.bt - .5) * 6 : 0));
    const p = mkP(ROLES[ro][0], lvl, RI(20, 29), lvl + RI(0, 4), null, ro);
    p.ct = RI(1, 3);
    c.sq.push(p);
  }
}

/**
 * Intersaison de chaque club IA : vieillissement, retraites (35 ans, ou 33-34 ans une fois sur trois),
 * fins de contrat (65 % prolongés, les autres partent libres), deux jeunes de 18 ans, effectif complété à 22,
 * budget ramené vers le rang structurel du club (±3 % selon le classement), force recalculée.
 * Puis la liste des joueurs libres est nettoyée (moins de 35 ans, 70 au plus).
 */
export function aiRoll(g: GameState): void {
  for (const c of Object.values(g.clubs)) {
    c.sq = c.sq.filter(p => {
      if (p.lo) return true;
      ageP(p, 0, c.tac, 1);
      p.ct--;
      if (p.age >= 35 || (p.age >= 33 && random() < .35)) return false;
      if (p.ct <= 0) {
        if (random() < .65) { p.ct = RI(1, 3); return true; }
        g.free.push(p);
        return false;
      }
      return true;
    });
    for (let i = 0; i < 2; i++) {
      const lvl = LVL[c.div] - 8 + R(0, 5);
      c.sq.push(mkP(pick<Line>(['D', 'M', 'A', 'G']), lvl, 18, lvl + RI(4, 12)));
    }
    aiFill(c, 22);
    // budget : retour vers le rang structurel du club dans sa division (pas d'inflation infinie)
    const bd = DIV[c.div].bud, lo = Math.log(bd[0]), hi = Math.log(bd[1]);
    if (c.bt == null || c.bdiv !== c.div) {
      c.bt = cl((Math.log(Math.max(c.bud * (c.bdiv != null && c.bdiv < c.div ? 2 : 1), bd[0])) - lo) / (hi - lo), 0, 1);
      c.bdiv = c.div;
    }
    {
      const tb = g.tab && g.tab[c.div] ? table(g, c.div) : null, rk = tb ? tb.findIndex(t => t.id === c.id) + 1 : 9;
      c.bt = cl(c.bt + (rk && rk <= 4 ? .03 : rk >= 15 ? -.03 : 0) + R(-.02, .02), 0, 1);
    }
    const tgt = Math.exp(lo + c.bt * (hi - lo));
    c.bud = Math.round(cl(c.bud * .4 + tgt * .6 * R(.92, 1.08), bd[0] * .7, bd[1] * 1.2) / 1e5) * 1e5;
    c.s = clubStr(c);
  }
  g.free = g.free.filter(p => p.age < 35).slice(-70);
}

/**
 * Montées et descentes (g.mv) appliquées aux divisions. Les clubs qui descendent de Ligue 3 quittent le monde ;
 * de nouveaux clubs accèdent à la Ligue 3 pour qu'elle reste à 18. « ME » (notre club) suit les mêmes règles.
 */
export function worldMoves(g: GameState): void {
  const L = g.L, mv = g.mv!;
  for (let dv = 0; dv < 3; dv++) {
    (mv.down[dv] || []).forEach(id => {
      L[dv] = L[dv].filter(x => x !== id);
      if (dv > 0) { L[dv - 1].push(id); if (id !== 'ME') g.clubs[id].div = (dv - 1) as DivIndex; }
      else { if (g.clubs[id]) (g.gone = g.gone || {})[id] = { n: g.clubs[id].n, s: g.clubs[id].s }; delete g.clubs[id]; }
    });
  }
  for (let dv = 0; dv < 2; dv++) {
    (mv.up[dv] || []).forEach(id => {
      L[dv] = L[dv].filter(x => x !== id);
      L[dv + 1].push(id);
      if (id !== 'ME') g.clubs[id].div = (dv + 1) as DivIndex;
    });
  }
  while (L[0].length < 18) {
    const c = genClub(g, 0, null, R(0, .6));
    g.clubs[c.id] = c; L[0].push(c.id);
    g.news.unshift(`${c.n} accède à la Ligue 3`);
  }
}
