// Outils communs aux tests unitaires
import { readFileSync } from 'node:fs';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';

/** Copie profonde « à la JSON » */
export const plain = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Une vraie sauvegarde (joueurs SANS poste précis : partie créée avant les postes) */
export const save = (): GameState =>
  JSON.parse(readFileSync(new URL('../saves/v4-ligue3-j10.json', import.meta.url), 'utf8'));

/** Lance une fonction du portage avec une graine fixe ; renvoie une copie de son résultat */
export function seeded<T>(seed: number, f: () => T): T {
  setRandom(srng(seed));
  try { return plain(f()); } finally { setRandom(Math.random); }
}
