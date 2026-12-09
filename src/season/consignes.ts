// Consignes du président à l'entraîneur avant un gros match (étape 5). Le président ne fait pas la compo : il peut seulement
// demander de la prudence, du pressing ou une rotation, pour ce match-là. Les effets (moteur, fatigue, repos, réaction de
// l'entraîneur) sont appliqués par ourMatch (matchday.ts), d'après CONS (data/football.json).
import type { GameState } from '../types.ts';
import { CUPR } from '../data/economy.ts';
import { cupMine, euMine, nextOpp } from './matchday.ts';
import { poInvolved } from './playoffs.ts';
import { table } from './standings.ts';

/**
 * L'étape du calendrier en cours est-elle un gros match pour nous ? Renvoie sa raison, ou null :
 * derby ; choc en haut du classement (adversaire dans les 4 premiers, nous dans les 6 premiers) ; match pour le maintien
 * (les deux dans les 5 derniers) — en championnat, à partir de la 5e journée ; nos play-offs et barrages ; nos matchs
 * européens ; la Coupe de France à partir des 8es de finale. Ne modifie pas la partie et ne tire rien au hasard.
 */
export function grosMatch(g: GameState): string | null {
  if (!g.cal || g.ci == null || g.over) return null;
  const e = g.cal[g.ci];
  if (!e) return null;
  if (e.t === 'L') {
    const o = nextOpp(g);
    if (!o) return null;
    if (o.id === g.rival) return 'derby';
    if ((g.week ?? 0) < 4) return null;
    const ids = table(g, g.div).map(t => t.id), n = ids.length, me = ids.indexOf('ME') + 1, op = ids.indexOf(o.id) + 1;
    if (!me || !op) return null;
    if (me <= 6 && op <= 4) return 'choc en haut du classement';
    if (me > n - 5 && op > n - 5) return 'match pour le maintien';
    return null;
  }
  if (e.t === 'P') return poInvolved(g, e.k as number) ? ((e.k as number) <= 2 ? 'play-offs' : 'barrage') : null;
  if (e.t === 'E') return euMine(g, e) ? 'coupe d’Europe' : null;
  if (e.t === 'C') return cupMine(g, e) && (e.k as number) >= 6 ? `Coupe de France, ${CUPR[e.k as number].toLowerCase()}` : null;
  return null;
}
