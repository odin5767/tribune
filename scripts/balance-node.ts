// Banc d'équilibrage RAPIDE, sans navigateur : le jeu (src/legacy) tourne dans Node et un bot
// prend les mêmes décisions que celui du navigateur (scripts/bot.js).
// Usage : npm run balance                (30 saisons)
//         npm run balance -- 500         (500 saisons)
//         npm run balance -- 50 --seed 7 (rejoue exactement la même simulation)
import { writeFileSync } from 'node:fs';
import { loadGame } from './legacy-vm.ts';
import { report } from './balance-report.mjs';
import { srng } from '../src/util/random.ts';

const args = process.argv.slice(2);
const SEASONS = +(args.find(a => /^\d+$/.test(a)) || 30);
const si = args.indexOf('--seed');
const seed = si >= 0 ? +args[si + 1] : Math.floor(Math.random() * 1e9);

const game = loadGame();
game.setRandom(srng(seed));
const { botStep, botSnap } = game.L;

const res: any[] = [], errors: string[] = [];
let last = -1, steps = 0, seasons = 0;
const t0 = performance.now();
try {
  while (seasons < SEASONS && steps < SEASONS * 20000) {
    steps++;
    const G = game.getG();
    // Renvoi du président : on note et on recommence une partie (comme le bot du navigateur)
    if (G && G.over) { res.push({ over: G.over }); game.setG(null); continue; }
    // Photo du monde à chaque fin de saison, y compris en National 2 (le banc navigateur ratait ces saisons-là)
    if (G && G.modal && (G.modal.k === 'season' || G.modal.k === 'n2') && G.season !== last) { last = G.season; res.push({ ...botSnap(), n2: G.modal.k === 'n2' }); seasons++; }
    const r = botStep();
    if (r === 'stuck') { res.push({ stuck: `aucune action possible (saison ${G?.year}, ci ${G?.ci})` }); break; }
  }
} catch (e: any) {
  errors.push(String(e?.stack || e).split('\n').slice(0, 3).join(' '));
}
if (seasons < SEASONS && !errors.length && !res.some(r => r.stuck)) res.push({ stuck: `limite de ${steps} clics atteinte` });

console.log(`Graine : ${seed}  (npm run balance -- ${SEASONS} --seed ${seed} pour rejouer)`);
const problems = report(res, (performance.now() - t0) / 1000, errors);
// BALANCE_JSON=fichier : enregistre les mesures de chaque saison (pour comparer deux bancs)
if (process.env.BALANCE_JSON) writeFileSync(process.env.BALANCE_JSON, JSON.stringify(res.filter(r => r.divs)));
if (problems.length) process.exit(1);
