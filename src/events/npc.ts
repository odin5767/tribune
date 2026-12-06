// Personnages des dossiers du président : maire, ultras, agent, journaliste, président rival, actionnaire.
// Portage fidèle de core.js (npcInit, rel, relLbl, nm, memTxt). Ils se souviennent de tes choix.
import club from '../../data/club.json' with { type: 'json' };
import type { GameState } from '../types.ts';
import { LN } from '../data/football.ts';
import { cl, pick } from '../util/random.ts';
import { pname } from '../world/players.ts';
import { esc } from '../world/ourclub.ts';

/** Personnages : rôle et description, dans l'ordre de création */
export const NPCD = club.NPCD as Record<string, { r: string; d: string }>;

/** Crée les personnages (relation neutre, 50) */
export function npcInit(g: GameState): void {
  g.npc = {};
  Object.keys(NPCD).forEach(k => { g.npc![k] = { n: (k === 'maire' ? pick(['M.', 'Mme']) + ' ' + pick(LN) : pname()), rel: 50, mem: [] }; });
}
/** La relation avec k change de d ; avec un texte, il s'en souviendra (8 souvenirs au plus) */
export function rel(g: GameState, k: string, d: number, txt?: string): void {
  if (!g.npc) npcInit(g);
  const c = g.npc![k];
  c.rel = cl(c.rel + d);
  if (txt) { c.mem.unshift({ y: g.year, txt, d }); c.mem.length = Math.min(c.mem.length, 8); }
}
/** Allié, neutre, méfiant ou hostile */
export const relLbl = (v: number): string => v >= 70 ? 'Allié' : v >= 45 ? 'Neutre' : v >= 25 ? 'Méfiant' : 'Hostile';
/** Nom du personnage k */
export const nm = (g: GameState, k: string): string => { if (!g.npc) npcInit(g); return g.npc![k].n; };
/** Rappel de son dernier souvenir, pour le texte du dossier */
export const memTxt = (g: GameState, k: string): string => {
  if (!g.npc) npcInit(g);
  const m = g.npc![k].mem[0];
  return m ? ` <span class="hint">(Il n’a pas oublié : ${esc(m.txt)}, ${m.y}.)</span>` : '';
};
