// Entraîneurs : création, intérim, limogeage, embauche. Portage fidèle de core.js (genCoach, interim)
// et events.js (fire, hire), même ordre de tirages au hasard.
import type { Coach, Formation, GameState, StyleKey } from '../types.ts';
import { COACH_STY, DIV, FORMATIONS, STY, STYLES } from '../data/football.ts';
import { cl, pick, R, RI } from '../util/random.ts';
import { money } from '../economy/finances.ts';
import { pname } from './players.ts';
import { log, setForm } from './ourclub.ts';

/** Un entraîneur pour la division div : profil (bonus d'attributs), système et style préférés, salaire selon son niveau */
export function genCoach(div: number): Coach {
  const [st, b] = pick(STY), [lo, hi] = DIV[div].coach;
  const c = {
    n: pname(), st, tac: cl(RI(40, 70) + (b.tac || 0)), hum: cl(RI(40, 70) + (b.hum || 0)), jeu: cl(RI(35, 65) + (b.jeu || 0)),
    ego: cl(RI(30, 60) + (b.ego || 0)), conf: 65, pref: pick(FORMATIONS) as Formation, sty: pick(COACH_STY[st] || STYLES) as StyleKey,
  } as Coach;
  c.sal = Math.round(R(lo, hi) * (.6 + (c.tac + c.hum) / 250) / 1e3) * 1e3;
  return c;
}

/** L'adjoint assure l'intérim (moitié du salaire minimum de la division) */
export const interim = (g: GameState): Coach =>
  ({ n: 'L’adjoint (intérim)', st: 'Intérimaire', tac: 42, hum: 50, jeu: 40, ego: 20, conf: 55, sal: DIV[g.div].coach[0] * .5, pref: '4-4-2', sty: 'bloc' as StyleKey });

/** Limogeage : la moitié d'un an de salaire d'indemnités (sauf pour un intérimaire), l'adjoint prend la suite */
export function fire(g: GameState): void {
  if (!g.coach.st.startsWith('Intérim')) {
    g.cash -= g.coach.sal * .5;
    log(g, `${g.coach.n} est limogé (${money(g.coach.sal * .5)} d’indemnités).`);
  }
  g.coach = interim(g);
  setForm(g);
  g.morale = cl(g.morale - 1, -5, 5);
}

/** Embauche du candidat i (après le limogeage du précédent) */
export function hire(g: GameState, i: number): void {
  const c = g.cands![i];
  fire(g);
  g.coach = { ...c, conf: 65 };
  setForm(g);
  g.cands = null;
  g.media = cl(g.media + 2);
  log(g, `${c.n} (${c.st.toLowerCase()}) est le nouvel entraîneur.`);
}
