// Résultats de référence de l'ancien code (core.js, engine.js…), gardés sous forme d'empreintes dans
// tests/unit/__snapshots__/ depuis que cet ancien code a quitté le dépôt. Chaque test d'équivalence calcule le même
// résultat avec le portage et compare son empreinte à celle qu'avait l'original (même graine, même situation).
import { createHash } from 'node:crypto';
import { expect } from 'vitest';

/** Copie JSON aux clés triées : l'empreinte ne dépend pas de l'ordre de création des champs. G.saved (heure réelle de la
 * dernière sauvegarde) est exclu, comme dans `npm run fingerprint` */
const canon = (k: string, v: unknown) => k === 'saved' ? undefined :
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, (v as Record<string, unknown>)[x]])) : v;

/** Empreinte (SHA-256, 16 caractères) d'une valeur, à la manière de `npm run fingerprint` */
export const empreinte = (x: unknown): string =>
  createHash('sha256').update(JSON.stringify(x === undefined ? null : x, canon) ?? 'null').digest('hex').slice(0, 16);

/** Le résultat doit avoir l'empreinte enregistrée pour l'original (dans l'ordre des appels du test) */
export function gold(x: unknown, msg?: string): void {
  expect(empreinte(x), msg).toMatchSnapshot();
}
