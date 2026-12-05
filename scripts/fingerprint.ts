// Empreinte exacte d'une simulation : joue N saisons avec une graine fixe et calcule une empreinte
// (SHA-256) de l'état complet de la partie G à la fin. Sert à prouver qu'une optimisation ne change
// RIEN au jeu : même graine → même empreinte, avant et après.
// Usage : node scripts/fingerprint.ts [saisons=15] [graines=1,2,3]
import { createHash } from 'node:crypto';
import { loadGame } from './legacy-vm.ts';
import { srng } from '../src/util/random.ts';

const SEASONS = +(process.argv[2] || 15);
const SEEDS = (process.argv[3] || '1,2,3').split(',').map(Number);

for (const seed of SEEDS) {
  const game = loadGame();
  game.setRandom(srng(seed));
  const t0 = performance.now();
  let last = -1, seasons = 0;
  for (let i = 0; seasons < SEASONS && i < SEASONS * 20000; i++) {
    const G = game.getG();
    if (G?.over) { game.setG(null); continue; }
    if (G?.modal && (G.modal.k === 'season' || G.modal.k === 'n2') && G.season !== last) { last = G.season; seasons++; }
    if (game.L.botStep() === 'stuck') break;
  }
  const G = game.getG();
  // G.saved = heure réelle de la dernière sauvegarde (Date.now) : seule donnée non reproductible, exclue
  const hash = createHash('sha256').update(JSON.stringify(G, (k, v) => (k === 'saved' ? undefined : v))).digest('hex').slice(0, 16);
  console.log(`graine ${seed} : ${seasons} saisons, année ${G?.year}, trésorerie ${Math.round(G?.cash)} €, empreinte ${hash}  (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
}
