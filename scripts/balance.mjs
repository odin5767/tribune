// Banc d'équilibrage DANS LE NAVIGATEUR (lent) : le bot clique sur les vrais boutons du jeu.
// Usage : npm run balance:browser -- 30
// Le banc rapide, sans navigateur, est scripts/balance-node.ts (npm run balance).
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import { report } from './balance-report.mjs';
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

const fresh = async p => { await p.evaluate(() => new Promise(r => { localStorage.clear(); const q = indexedDB.deleteDatabase('tribune'); q.onsuccess = q.onerror = q.onblocked = () => r(); })); await p.reload(); await p.waitForSelector('#start, #go, [data-load]'); };
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(url); await fresh(page);
const t0 = Date.now();
const res = await page.evaluate(BOT, SEASONS);
await browser.close();

const problems = report(res, (Date.now() - t0) / 1000, errors);
// BALANCE_JSON=fichier : enregistre les mesures de chaque saison (pour comparer deux bancs)
if (process.env.BALANCE_JSON) writeFileSync(process.env.BALANCE_JSON, JSON.stringify(res.filter(r => r.divs)));
if (problems.length) process.exit(1);
