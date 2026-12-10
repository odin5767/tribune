// Photos de la partie prises juste avant certains appels (seasonEnd, aiWindow…), pendant que le bot joue.
// Le test remplace le module par une copie dont les fonctions espionnées photographient d'abord la partie :
//   vi.mock('../../src/season/seasonEnd.ts', async orig => (await import('./espion.ts')).espionner(await orig(), ['seasonEnd']));
// (seuls les appels venant d'un autre module passent par la copie, comme ceux du bot et de advance)
// Ce fichier n'importe rien du jeu : il est chargé pendant le remplacement du module.

const photos: unknown[] = [];
let actif = false;

/** Copie du module dont les fonctions nommées photographient la partie (et, avecArg, leur premier argument) avant d'agir */
export function espionner<M extends Record<string, unknown>>(m: M, noms: string[], avecArg = false): M {
  const copie: Record<string, unknown> = { ...m };
  for (const n of noms) {
    const f = m[n] as (g: unknown, ...a: unknown[]) => unknown;
    copie[n] = (g: unknown, ...a: unknown[]) => {
      if (actif) {
        const G = JSON.parse(JSON.stringify(g));
        photos.push(avecArg ? [n, G, JSON.parse(JSON.stringify(a[0] ?? null))] : G);
      }
      return f(g, ...a);
    };
  }
  return copie as M;
}

/** Photos prises pendant f() */
export function photographier<T = any>(f: () => void): T[] {
  photos.length = 0; actif = true;
  try { f(); } finally { actif = false; }
  return photos.splice(0) as T[];
}
