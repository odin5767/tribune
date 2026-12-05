// Outils des tests qui comparent le portage à l'ancien jeu COMPLET (sim, saison, événements),
// joué par le bot du banc d'équilibrage et photographié en cours de route.
import { loadGame } from '../../scripts/legacy-vm.ts';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';

export function gameHarness(names: string[], hook = '') {
  const game = loadGame(names, hook);
  /** Fonctions de l'ancien code (elles lisent et modifient leur G global) */
  const L = game.L as Record<string, any>;

  /** Photos (copies) de la partie toutes les `every` actions du bot, quand keep(G) est vrai */
  function snapshots(seed: number, steps: number, every: number, keep: (g: any) => boolean): GameState[] {
    game.setRandom(srng(seed));
    game.setG(null);
    const out: GameState[] = [];
    for (let i = 0; i < steps; i++) {
      if (game.L.botStep() === 'over') game.setG(null);
      const g = game.getG();
      if (i % every === 0 && g && keep(g)) out.push(plain(g));
    }
    return out;
  }

  /**
   * Même calcul dans l'ancien code (sur une copie mise dans G) et dans le nouveau (sur une autre copie), même graine.
   * Renvoie [nouveau, ancien] : le résultat et, si withState, l'état complet après coup.
   */
  function same<T>(g: GameState, seed: number, old: (G: any) => T, neu: (g: GameState) => T, withState = true): [unknown, unknown] {
    const A = plain(g), B = plain(g);
    game.setG(A); game.setRandom(srng(seed));
    const a = plain(withState ? [old(A), A] : old(A));
    setRandom(srng(seed));
    const b = plain(withState ? [neu(B), B] : neu(B));
    setRandom(Math.random);
    return [b, a];
  }

  return { game, L, snapshots, same };
}
