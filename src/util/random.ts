// Hasard et petits utilitaires, repris de src/legacy/core.js et visuals.js.
// Le générateur est injectable : le jeu utilise Math.random, les tests une graine fixe.

let rnd: () => number = Math.random;

/** Remplace la source de hasard (tests, simulations reproductibles). Renvoie l'ancienne. */
export function setRandom(f: () => number): () => number {
  const old = rnd;
  rnd = f;
  return old;
}
export const random = (): number => rnd();

/** Réel dans [a, b[ */
export const R = (a: number, b: number): number => a + rnd() * (b - a);
/** Entier dans [a, b] */
export const RI = (a: number, b: number): number => Math.floor(R(a, b + 1));
export const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
export const shuffle = <T>(a: T[]): T[] => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const uid = (): string => rnd().toString(36).slice(2, 9);
/** Borne x dans [a, b] (par défaut 0-100) */
export const cl = (x: number, a = 0, b = 100): number => Math.max(a, Math.min(b, x));

/** Empreinte (FNV-1a) d'une chaîne : sert de graine stable (poste d'un joueur, blason…) */
export const hsh = (s: unknown): number => {
  let h = 2166136261;
  for (const ch of String(s)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
/** Générateur pseudo-aléatoire à graine (mulberry32) */
export const srng = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
