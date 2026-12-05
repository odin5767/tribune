// Classements. Portage fidèle de sim.js (rec, table).
import type { GameState, TableRow } from '../types.ts';

/** Enregistre un match a-b (x buts à y) dans le classement t */
export function rec(t: Record<string, TableRow>, a: string, b: string, x: number, y: number): void {
  const A = t[a], B = t[b];
  A.P++; B.P++; A.F += x; A.A += y; B.F += y; B.A += x;
  if (x > y) { A.W++; B.L++; A.pts += 3; } else if (x < y) { B.W++; A.L++; B.pts += 3; } else { A.D++; B.D++; A.pts++; B.pts++; }
}

/** Classement de la division d : points, puis différence de buts, puis buts marqués */
export const table = (g: GameState, d: number): (TableRow & { id: string })[] =>
  Object.entries(g.tab![d])
    .sort((a, b) => b[1].pts - a[1].pts || (b[1].F - b[1].A) - (a[1].F - a[1].A) || b[1].F - a[1].F)
    .map(([id, t]) => ({ id, ...t }));
