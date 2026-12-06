// Modèle rapide des matchs entre clubs IA, tirs au but, calendrier. Portage fidèle de sim.js (pois, play,
// aiM, pens) et core.js (rr), même ordre de tirages au hasard.
import type { GameState } from '../types.ts';
import { cl, R, random } from '../util/random.ts';

/** Tirage de Poisson de moyenne l (nombre de buts) */
export function pois(l: number): number {
  const L = Math.exp(-l);
  let k = 0, p = 1;
  do { k++; p *= random(); } while (p > L);
  return k - 1;
}

/** Score d'un match entre deux forces sa (domicile) et sb ; hb = avantage du terrain */
export function play(sa: number, sb: number, hb: number): [number, number] {
  const d = (sa + hb - sb) / 12;
  return [pois(cl(1.3 * Math.exp(d * .55), .2, 4.2)), pois(cl(1.1 * Math.exp(-d * .55), .2, 4.2))];
}

/** Match entre deux clubs IA (forme du jour : ±3 sur la force de chacun) */
export const aiM = (g: GameState, a: string, b: string, hb = 2.5): [number, number] =>
  play(g.clubs[a].s + R(-3, 3), g.clubs[b].s + R(-3, 3), hb);

/** Tirs au but : le club de force sa l'emporte-t-il ? (entre 25 % et 75 %) */
export const pens = (sa: number, sb: number): boolean => random() < cl(.5 + (sa - sb) / 60, .25, .75);

/**
 * Calendrier aller-retour de n clubs (méthode du tourniquet) : 2(n−1) journées de n/2 matchs [domicile, extérieur],
 * en évitant autant que possible deux matchs de suite au même endroit.
 */
export function rr(n: number): [number, number][][] {
  const t = [...Array(n).keys()], rounds: [number, number][][] = [], last: number[] = Array(n).fill(0), hc: number[] = Array(n).fill(0);
  for (let r = 0; r < n - 1; r++) {
    const m: [number, number][] = [];
    for (let i = 0; i < n / 2; i++) {
      let a = t[i], b = t[n - 1 - i];
      if (last[a] === 1 && last[b] !== 1 || last[b] === -1 && last[a] !== -1 || (last[a] === last[b] && hc[a] > hc[b])) [a, b] = [b, a];
      last[a] = 1; last[b] = -1; hc[a]++;
      m.push([a, b]);
    }
    rounds.push(m);
    t.splice(1, 0, t.pop()!);
  }
  return rounds.concat(rounds.map(m => m.map(([a, b]) => [b, a] as [number, number])));
}
