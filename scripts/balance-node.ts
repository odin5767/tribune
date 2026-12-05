// Banc d'équilibrage RAPIDE, sans navigateur : le jeu (src/legacy) tourne dans Node et un bot
// prend les mêmes décisions que celui du navigateur (scripts/bot.js).
// Usage : npm run balance                        (30 saisons)
//         npm run balance -- 500                 (500 saisons)
//         npm run balance -- 50 --seed 7         (rejoue exactement la même simulation)
//         npm run balance -- 50 --jobs 4         (4 mondes indépendants en parallèle, graines différentes)
import { writeFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { report } from './balance-report.mjs';
import { runWorld, type WorldResult } from './balance-world.ts';

const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(name); return i >= 0 ? +args[i + 1] : null; };
const SEASONS = +(args.find((a, i) => /^\d+$/.test(a) && !/^--/.test(args[i - 1] ?? '')) || 30);
const JOBS = Math.max(1, opt('--jobs') ?? 1);
const seed0 = opt('--seed') ?? Math.floor(Math.random() * 1e9);
const seeds = Array.from({ length: JOBS }, (_, k) => seed0 + k);

const t0 = performance.now();
const worlds: WorldResult[] = JOBS === 1
  ? [runWorld(seed0, SEASONS)]
  : await Promise.all(seeds.map(seed => new Promise<WorldResult>((ok, ko) => {
      const w = new Worker(new URL('./balance-worker.ts', import.meta.url), { workerData: { seed, seasons: SEASONS } });
      w.once('message', ok);
      w.once('error', ko);
    })));
const wall = (performance.now() - t0) / 1000;

let problems: string[] = [];
if (JOBS === 1) {
  const w = worlds[0];
  console.log(`Graine : ${w.seed}  (npm run balance -- ${SEASONS} --seed ${w.seed} pour rejouer)`);
  problems = report(w.res, w.seconds, w.errors);
} else {
  // Plusieurs mondes : un résumé par monde (moyennes après 10 saisons de mise en route) + garde-fous de chacun
  const names = ['L3', 'L2', 'L1'];
  const summary = (res: any[]) => {
    const s = res.filter(r => r.divs).slice(10), o: Record<string, number> = { saisons: res.filter(r => r.divs).length };
    names.forEach((d, i) => (['niveau', 'budgetM', 'effectif'] as const).forEach(k => {
      o[`${d} ${k}`] = +(s.reduce((a, r) => a + r.divs[i][k], 0) / Math.max(1, s.length)).toFixed(1);
    }));
    return o;
  };
  const rows: Record<string, Record<string, number>> = {};
  for (const w of worlds) {
    const p = report(w.res, w.seconds, w.errors, true); // le détail de chaque monde serait trop long
    problems.push(...p.map(x => `graine ${w.seed} : ${x}`));
    rows[`graine ${w.seed}`] = summary(w.res);
  }
  const all = Object.values(rows), keys = Object.keys(all[0]).filter(k => k !== 'saisons');
  rows['moyenne'] = Object.fromEntries([['saisons', all.reduce((a, r) => a + r.saisons, 0)],
    ...keys.map(k => [k, +(all.reduce((a, r) => a + r[k], 0) / all.length).toFixed(1)])]);
  console.log(`\n${JOBS} mondes × ${SEASONS} saisons en ${wall.toFixed(1)} s (graines ${seeds[0]} à ${seeds[seeds.length - 1]} ; rejouer un monde : --seed N)\n`);
  console.table(rows);
  if (problems.length) console.log('\nÉCHEC :\n- ' + problems.join('\n- '));
  else console.log('\nOK : les mondes restent équilibrés.');
}
// BALANCE_JSON=fichier : enregistre les mesures de chaque saison (pour comparer deux bancs)
if (process.env.BALANCE_JSON) writeFileSync(process.env.BALANCE_JSON, JSON.stringify(JOBS === 1 ? worlds[0].res.filter(r => r.divs) : worlds.map(w => ({ seed: w.seed, res: w.res.filter(r => r.divs) }))));
if (problems.length) process.exit(1);
