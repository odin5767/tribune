// Banc d'équilibrage : simule N saisons sans interface et vérifie que le monde reste réaliste.
// Usage : npm run balance            (30 saisons)
//         npm run balance -- 100     (100 saisons)
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const SEASONS = +(process.argv[2] || 30);
const url = pathToFileURL(resolve('dist/test.html')).href;

const BOT = async (SEAS) => {
  const sel = ['#tutook','#celebok','#lvnext:not([hidden])','#lvskip:not([hidden])','#ok','#n2go','[data-obj="0"]','[data-abo="1"]','#nclose','#closeSheet','#cmpclose','#clubclose','[data-ch]','#nd','#go'];
  const out = []; let last = -1, steps = 0;
  const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length) * 10) / 10;
  const snap = () => { const G = window.__G();
    return { year: G.year, div: G.div, cash: Math.round(G.cash / 1e3),
      divs: [0, 1, 2].map(d => { const ids = G.L[d].filter(x => x !== 'ME');
        const top = ids.map(i => { const q = G.clubs[i].sq.map(p => p.r).sort((a, b) => b - a).slice(0, 11); return avg(q); });
        return { niveau: avg(top), budgetM: avg(ids.map(i => G.clubs[i].bud / 1e6)), effectif: avg(ids.map(i => G.clubs[i].sq.length)) }; }) }; };
  while (out.length < SEAS && steps < 300000) {
    steps++; const G = window.__G();
    if (G && G.opt) G.opt.live = false;
    if (G && G.actio < 40) G.actio = 40; // le bot est passif : on empêche le renvoi pour observer le monde
    if (!G) { document.querySelector('#start')?.click(); continue; }
    if (G.over) { out.push({ over: G.over }); window.__set(() => null); document.querySelector('#start')?.click(); continue; }
    if (G.modal && G.modal.k === 'season' && G.season !== last) { last = G.season; out.push(snap()); }
    let done = false;
    for (const s of sel) { const el = document.querySelector(s); if (el && !el.disabled) {
      if (s === '[data-ch]') { const a = document.querySelectorAll(s); a[Math.floor(Math.random() * a.length)].click(); } else el.click();
      done = true; break; } }
    if (!done) { const t = document.querySelector('[data-tab="bureau"]'); if (t) t.click(); else { out.push({ stuck: document.body.innerText.slice(0, 200) }); break; } }
    if (steps % 400 === 0) await new Promise(r => setTimeout(r, 0));
  }
  return out;
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.reload();
const t0 = Date.now();
const res = await page.evaluate(BOT, SEASONS);
await browser.close();

const seasons = res.filter(r => r.divs);
const names = ['Ligue 3', 'Ligue 2', 'Ligue 1'];
console.log(`\n${seasons.length} saisons simulées en ${((Date.now() - t0) / 1000).toFixed(1)} s\n`);
console.table(seasons.map(s => Object.fromEntries([['année', s.year], ...s.divs.flatMap((d, i) => [[`${names[i]} niveau`, d.niveau], [`${names[i]} budget M€`, d.budgetM], [`${names[i]} effectif`, d.effectif]])])));

// Garde-fous : bornes réalistes. Si une valeur sort, le test échoue.
const last = seasons.slice(-5), problems = [];
const LIM = [ { niveau: [52, 61], budget: [2, 9], eff: [20, 27] },
              { niveau: [60, 70], budget: [8, 40], eff: [20, 27] },
              { niveau: [71, 80], budget: [60, 200], eff: [20, 27] } ];
last.forEach(s => s.divs.forEach((d, i) => { const L = LIM[i];
  if (d.niveau < L.niveau[0] || d.niveau > L.niveau[1]) problems.push(`${s.year} ${names[i]} : niveau ${d.niveau} hors [${L.niveau}]`);
  if (d.budgetM < L.budget[0] || d.budgetM > L.budget[1]) problems.push(`${s.year} ${names[i]} : budget ${d.budgetM} M€ hors [${L.budget}]`);
  if (d.effectif < L.eff[0] || d.effectif > L.eff[1]) problems.push(`${s.year} ${names[i]} : effectif ${d.effectif} hors [${L.eff}]`); }));
if (errors.length) problems.push('Erreurs JavaScript : ' + errors.slice(0, 3).join(' | '));
if (res.some(r => r.stuck)) problems.push('Le bot est resté bloqué : ' + res.find(r => r.stuck).stuck);
if (problems.length) { console.log('\nÉCHEC :\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('\nOK : le monde reste équilibré.');
