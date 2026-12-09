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
// offres des clubs IA pour nos joueurs : actives comme dans le jeu, sauf avec --sans-offres (banc de l'original)
const OFFRES = !args.includes('--sans-offres');
const seeds = Array.from({ length: JOBS }, (_, k) => seed0 + k);

const t0 = performance.now();
const worlds: WorldResult[] = JOBS === 1
  ? [runWorld(seed0, SEASONS, OFFRES)]
  : await Promise.all(seeds.map(seed => new Promise<WorldResult>((ok, ko) => {
      const w = new Worker(new URL('./balance-worker.ts', import.meta.url), { workerData: { seed, seasons: SEASONS, offres: OFFRES } });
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
  // Budgets moyens (moyenne des mondes) dans les repères de réalisme de CLAUDE.md, plus serrés que les bornes de chaque monde
  // (balance-report.mjs) : un monde seul est trop bruité (L1 : 110 à 145 M€ selon la graine), la moyenne de 4 mondes ou plus
  // ne l'est pas. Une dérive des budgets (inflation) ne peut pas grimper sans fin, car le rang des clubs (`bt`, aiRoll) et
  // leur budget sont bornés : elle se voit comme un niveau trop haut. Ex. : un rang qui monte de 0,01 par saison mène la L1 à
  // 164 M€ ; le banc échoue.
  const REEL = [[3, 7], [15, 30], [90, 160]];
  if (JOBS >= 4) names.forEach((d, i) => { const b = rows['moyenne'][`${d} budgetM`], [lo, hi] = REEL[i];
    if (b < lo || b > hi) problems.push(`${d} : budget moyen ${b} M€ (moyenne des mondes) hors des repères [${lo}, ${hi}]`); });
  // Tendance des budgets, pour information : pente de chaque monde après 10 saisons de mise en route, en % du budget moyen
  // de la division par saison, moyennée sur les mondes
  const pente = (xs: number[]) => { const n = xs.length, mx = (n - 1) / 2, my = xs.reduce((a, v) => a + v, 0) / n;
    let a = 0, b = 0; xs.forEach((v, i) => { a += (i - mx) * (v - my); b += (i - mx) ** 2; }); return a / b; };
  const tend = names.map((d, i) => {
    const per = worlds.map(w => { const xs = w.res.filter(r => r.divs).slice(10).map(r => r.divs[i].budgetM);
      return xs.length < 20 ? null : 100 * pente(xs) / (xs.reduce((a, v) => a + v, 0) / xs.length); }).filter(x => x != null) as number[];
    return per.length ? per.reduce((a, v) => a + v, 0) / per.length : null;
  });
  if (tend.every(t => t != null)) {
    console.log('\nTendance des budgets (moyenne des mondes, après 10 saisons) : ' + names.map((d, i) => `${d} ${tend[i]! >= 0 ? '+' : ''}${tend[i]!.toFixed(2)} %/saison`).join(', '));
  }
  if (problems.length) console.log('\nÉCHEC :\n- ' + problems.join('\n- '));
  else console.log('\nOK : les mondes restent équilibrés.');
}
// BALANCE_JSON=fichier : enregistre les mesures de chaque saison (pour comparer deux bancs)
if (process.env.BALANCE_JSON) writeFileSync(process.env.BALANCE_JSON, JSON.stringify(JOBS === 1 ? worlds[0].res.filter(r => r.divs) : worlds.map(w => ({ seed: w.seed, res: w.res.filter(r => r.divs) }))));
if (problems.length) process.exit(1);
