// Affiche du prochain match (Bureau) et ce qui arrive ensuite : places au classement, enjeu, prochains rendez-vous
// (derby, fin ou ouverture du mercato, Coupe de France, Europe, dernières journées). Fonction pure, aucun tirage.
import type { GameState } from '../types.ts';
import { DIV } from '../data/football.ts';
import { clubName, win } from '../world/ourclub.ts';
import { grosMatch } from './consignes.ts';
import { table } from './standings.ts';

const JOUR = 864e5;
const ouvert = (t: number): boolean => { const d = new Date(t), m = d.getMonth(), day = d.getDate(); return m === 7 || (m === 8 && day <= 1) || m === 0 || (m === 1 && day <= 2); };
const dans = (n: number) => n <= 1 ? 'demain' : `dans ${n} jours`;

/** L'adversaire de notre journée de championnat r */
function adv(g: GameState, r: number): string | null {
  for (let d = 0; d < 3; d++) {
    const m = g.fix?.[d]?.[r]?.find(([a, b]) => g.L[d][a] === 'ME' || g.L[d][b] === 'ME');
    if (m) return g.L[d][m[0]] === 'ME' ? g.L[d][m[1]] : g.L[d][m[0]];
  }
  return null;
}

const ENJEU: Record<string, string> = {
  derby: 'Derby : toute la ville ne parle que de ça.',
  'choc en haut du classement': 'Choc au sommet : les points comptent double.',
  'match pour le maintien': 'Match pour le maintien : interdit de perdre.',
  'play-offs': 'Play-offs : la montée se joue maintenant.',
  barrage: 'Barrage : une saison entière en 180 minutes.',
  'coupe d’Europe': 'Soirée européenne : tout le pays regarde.',
};

/** Ce que montre l'affiche : rangs et points (championnat), enjeu, prochains rendez-vous (au plus trois) */
export function affiche(g: GameState) {
  const e = g.cal?.[g.ci!];
  if (!e) return null;
  const T = table(g, g.div), rk = (id: string) => T.findIndex(t => t.id === id) + 1, pts = (id: string) => T.find(t => t.id === id)?.pts ?? 0;
  const o = e.t === 'L' ? adv(g, e.r!) : null;
  const r = grosMatch(g);
  let enjeu = r ? (ENJEU[r] || (r.startsWith('Coupe de France') ? `${r[0].toUpperCase()}${r.slice(1)} : le tirage a parlé, à toi de jouer.` : '')) : '';
  if (!enjeu && o && rk(o) === 1) enjeu = 'Le leader du championnat est au programme.';
  if (!enjeu && o && e.t === 'L' && rk('ME') === 1) enjeu = 'Tout le monde veut battre le leader : c’est toi.';
  const now = e.d as number, suite: string[] = [];
  for (let i = g.ci! + 1; i < g.cal!.length && suite.length < 3; i++) {
    const x = g.cal![i], n = Math.round(((x.d as number) - now) / JOUR);
    if (x.t === 'L' && g.rival && adv(g, x.r!) === g.rival && !suite.some(s => s.startsWith('Derby'))) suite.push(`Derby contre ${clubName(g, g.rival)} ${dans(n)}`);
    else if (x.t === 'C' && !suite.some(s => s.startsWith('Coupe')) && g.cup?.alive) suite.push(`Coupe de France ${dans(n)}`);
    else if (x.t === 'E' && !suite.some(s => s.startsWith('Europe')) && g.eu?.alive) suite.push(`Europe ${dans(n)}`);
    if (n > 60) break;
  }
  // mercato : fermeture ou ouverture
  for (let i = g.ci! + 1; i < g.cal!.length; i++) {
    const x = g.cal![i], n = Math.round(((x.d as number) - now) / JOUR);
    if (n > 45) break;
    if (win(g) && !ouvert(x.d as number)) { suite.unshift(`Fin du mercato ${dans(n)}`); break; }
    if (!win(g) && ouvert(x.d as number)) { suite.push(`Ouverture du mercato ${dans(n)}`); break; }
  }
  const left = g.fix?.[g.div] ? g.fix[g.div].length - (g.week || 0) : 0;
  if (left > 0 && left <= 5) suite.push(left === 1 ? 'Dernière journée de championnat !' : `Plus que ${left} journées de championnat`);
  return {
    me: e.t === 'L' ? { rk: rk('ME'), pts: pts('ME') } : null,
    op: o ? { rk: rk(o), pts: pts(o) } : null,
    div: DIV[g.div].n, enjeu, suite: suite.slice(0, 3),
  };
}
