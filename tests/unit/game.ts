// Outils des tests qui vérifient le portage sur des parties COMPLÈTES (saison, événements, mercato…), jouées par le bot
// du banc d'équilibrage et photographiées en cours de route. Les résultats sont comparés aux empreintes qu'avait
// l'ancien code dans les mêmes situations, avec la même graine (gold.ts).
import { plain } from './helpers.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import { botGame, botStep } from '../../src/season/bot.ts';
import type { GameState } from '../../src/types.ts';

/** Photos (copies) de la partie toutes les `every` actions du bot, quand keep(G) est vrai */
export function snapshots(seed: number, steps: number, every: number, keep: (g: any) => boolean): GameState[] {
  const s = botGame(), out: GameState[] = [];
  setRandom(srng(seed));
  try {
    for (let i = 0; i < steps; i++) {
      if (botStep(s) === 'over') s.g = null;
      if (i % every === 0 && s.g && keep(s.g)) out.push(plain(s.g));
    }
  } finally { setRandom(Math.random); }
  return out;
}

/** Calcul du portage sur une copie de g, avec la graine donnée : le résultat et, si withState, l'état complet après coup */
export function run<T>(g: GameState, seed: number, neu: (g: GameState) => T, withState = true): unknown {
  const B = plain(g);
  setRandom(srng(seed));
  try { return plain(withState ? [neu(B), B] : neu(B)); } finally { setRandom(Math.random); }
}

/** Le bot joue `steps` actions avec la graine donnée (nouvelle partie à chaque fin de mandat) : pour photographier() */
export function jouer(seed: number, steps: number): void {
  const s = botGame();
  setRandom(srng(seed));
  try { for (let i = 0; i < steps; i++) if (botStep(s) === 'over') s.g = null; } finally { setRandom(Math.random); }
}
