// Outils communs aux tests unitaires
import { readFileSync } from 'node:fs';
import { loadLegacy, plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';

/** Ancien code chargé une seule fois par fichier de test */
export const legacy = loadLegacy();
export { plain };

/** Une vraie sauvegarde (joueurs SANS poste précis : partie créée avant les postes) */
export const save = (): GameState =>
  JSON.parse(readFileSync(new URL('../saves/v4-ligue3-j10.json', import.meta.url), 'utf8'));

/**
 * Lance la même fonction dans l'ancien code et dans le nouveau avec la même graine,
 * sur deux copies indépendantes des données (les fonctions peuvent modifier les joueurs).
 */
export function both<T>(seed: number, old: () => T, neu: () => T): [T, T] {
  legacy.setRandom(srng(seed));
  const a = plain(old());
  setRandom(srng(seed));
  const b = plain(neu());
  setRandom(Math.random);
  return [a, b];
}
