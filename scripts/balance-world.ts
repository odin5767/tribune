// Simule un monde : le jeu tel qu'il est assemblé pour le navigateur (portage TypeScript + src/legacy/bridge.js)
// tourne dans Node et le bot (scripts/bot.js) joue jusqu'à N fins de saison.
// Utilisé par scripts/balance-node.ts, directement ou dans des fils d'exécution parallèles.
import { loadBuilt } from './legacy-vm.ts';
import { srng } from '../src/util/random.ts';

export interface WorldResult { seed: number; res: any[]; errors: string[]; seconds: number }

/** offres : réglages du jeu ajoutés depuis l'original (offres des clubs IA pour nos joueurs, conférences de presse, assemblée générale, groupes de supporters, dernier jour du mercato), actifs
 * comme dans le jeu ; --sans-offres pour les ôter (banc de l'original) */
export function runWorld(seed: number, SEASONS: number, offres = true): WorldResult {
  const game = loadBuilt(['T']);
  game.setRandom(srng(seed));
  const { botStep, botSnap } = game.L;
  const res: any[] = [], errors: string[] = [];
  let last = -1, steps = 0, seasons = 0;
  const t0 = performance.now();
  try {
    while (seasons < SEASONS && steps < SEASONS * 20000) {
      steps++;
      const G = game.getG();
      if (G && offres && G.opt && G.opt.offres == null) { Object.assign(G.opt, { offres: true, presse: true, ag: true, grp: true, dl: true }); G.grp = game.L.T.grpInit(G); }
      // Renvoi du président : on note et on recommence une partie (comme le bot du navigateur)
      if (G && G.over) { res.push({ over: G.over }); game.setG(null); continue; }
      // Photo du monde à chaque fin de saison, y compris en National 2 (le banc navigateur ratait ces saisons-là)
      if (G && G.modal && (G.modal.k === 'season' || G.modal.k === 'n2') && G.season !== last) {
        last = G.season; res.push({ ...botSnap(), n2: G.modal.k === 'n2' }); seasons++;
      }
      const r = botStep();
      if (r === 'stuck') { res.push({ stuck: `aucune action possible (saison ${G?.year}, ci ${G?.ci})` }); break; }
    }
  } catch (e: any) {
    errors.push(String(e?.stack || e).split('\n').slice(0, 3).join(' '));
  }
  if (seasons < SEASONS && !errors.length && !res.some(r => r.stuck)) res.push({ stuck: `limite de ${steps} clics atteinte` });
  return { seed, res, errors, seconds: (performance.now() - t0) / 1000 };
}
