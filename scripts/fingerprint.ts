// Empreinte exacte d'une simulation : joue N saisons avec une graine fixe et calcule une empreinte
// (SHA-256) de l'état complet de la partie G à la fin. Sert à prouver qu'une optimisation ne change
// RIEN au jeu : même graine → même empreinte, avant et après.
// Usage : node scripts/fingerprint.ts [saisons=15] [graines=1,2,3] [--ts | --built]
//   --ts : la partie est jouée par le portage TypeScript (src/season/bot.ts) au lieu de l'ancien code ;
//          les empreintes doivent être les mêmes.
//   --built : le jeu tel qu'il est assemblé pour le navigateur (portage + src/legacy/bridge.js), joué par scripts/bot.js.
import { createHash } from 'node:crypto';
import { loadBuilt, loadGame } from './legacy-vm.ts';
import { setRandom, srng } from '../src/util/random.ts';
import { botGame, botStep } from '../src/season/bot.ts';

const args = process.argv.slice(2).filter(a => !a.startsWith('--')), TS = process.argv.includes('--ts'), BUILT = process.argv.includes('--built');
const SEASONS = +(args[0] || 15);
const SEEDS = (args[1] || '1,2,3').split(',').map(Number);

/** Joueur de partie : l'ancien code dans node:vm, ou le portage */
function player(seed: number) {
  if (TS) {
    const s = botGame();
    setRandom(srng(seed));
    return { getG: () => s.g, reset: () => { s.g = null; }, step: () => botStep(s) };
  }
  const game = BUILT ? loadBuilt() : loadGame();
  game.setRandom(srng(seed));
  return { getG: () => game.getG(), reset: () => game.setG(null), step: () => game.L.botStep() as string };
}

for (const seed of SEEDS) {
  const pl = player(seed);
  const t0 = performance.now();
  let last = -1, seasons = 0;
  for (let i = 0; seasons < SEASONS && i < SEASONS * 20000; i++) {
    const G = pl.getG();
    if (G?.over) { pl.reset(); continue; }
    if (G?.modal && (G.modal.k === 'season' || G.modal.k === 'n2') && G.season !== last) { last = G.season; seasons++; }
    if (pl.step() === 'stuck') break;
  }
  const G = pl.getG()!;
  // G.saved = heure réelle de la dernière sauvegarde (Date.now) : seule donnée non reproductible, exclue.
  // Empreinte « canonique » : clés triées, indépendante de l'ordre de création des champs (comparable entre l'original
  // et le portage). L'empreinte « brute » (ordre des champs compris) reste affichée pour l'original.
  const sha = (t: string) => createHash('sha256').update(t).digest('hex').slice(0, 16);
  const canon = (k: string, v: unknown) => k === 'saved' ? undefined
    : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, (v as Record<string, unknown>)[x]])) : v;
  const raw = TS || BUILT ? '' : `, brute ${sha(JSON.stringify(G, (k, v) => (k === 'saved' ? undefined : v)))}`;
  console.log(`${TS ? '[portage] ' : BUILT ? '[jeu assemblé] ' : ''}graine ${seed} : ${seasons} saisons, année ${G?.year}, trésorerie ${Math.round(G?.cash)} €, empreinte ${sha(JSON.stringify(G, canon))}${raw}  (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
}
