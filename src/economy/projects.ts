// Chantiers du stade et du club : libellé et inauguration. Portage fidèle de core.js (projLabel, applyProj).
import type { GameState, Project } from '../types.ts';
import { ITEMS } from '../data/economy.ts';
import { cl } from '../util/random.ts';
import { capSum, lv } from './stadium.ts';
import { log } from '../world/ourclub.ts';

/** « Agrandissement : Virage Nord (+1 000 places) », « Toit : Tribune Est », « Pelouse : Hybride » */
export const projLabel = (g: GameState, p: Project): string =>
  p.k === 'ext' ? `Agrandissement : ${g.inf!.st[p.st!].n} (+${p.seats!.toLocaleString('fr-FR')} places)`
    : p.k === 'cov' ? `Toit : ${g.inf!.st[p.st!].n}`
      : `${ITEMS[p.k].t} : ${ITEMS[p.k].lv![lv(g, p.k) + 1] || ''}`;

/** Fin d'un chantier : places, toit ou niveau d'équipement en plus, inauguration (+3 de médias) */
export function applyProj(g: GameState, p: Project): void {
  const lbl = projLabel(g, p);
  if (p.k === 'ext') { g.inf!.st[p.st!].cap += p.seats!; g.cap = capSum(g); }
  else if (p.k === 'cov') g.inf!.st[p.st!].cov = 1;
  else if (p.k === 'loge') g.loges++;
  else if (p.k === 'train') g.train++;
  else if (p.k === 'form') g.form++;
  else g.inf!.lvl[p.k]++;
  log(g, `Inauguration — ${lbl}. Ruban coupé, discours trop long.`);
  g.media = cl(g.media + 3);
}
