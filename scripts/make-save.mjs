// Fabrique une sauvegarde de test dans tests/saves/ : joue une partie jusqu'à la journée voulue et gèle G.
// Usage : node scripts/make-save.mjs <nom> [journée]     (ex. : node scripts/make-save.mjs v4-ligue3-j10 10)
// À lancer AVANT de modifier la structure de G, pour garder une sauvegarde de l'ancienne version.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
import { build } from './build.mjs';

const name = process.argv[2], WEEK = +(process.argv[3] || 10);
if (!name) { console.log('Usage : node scripts/make-save.mjs <nom> [journée]'); process.exit(1); }
mkdirSync('dist', { recursive: true });
writeFileSync('dist/test.html', await build({ expose: true }));

const fresh = async p => { await p.evaluate(() => new Promise(r => { localStorage.clear(); const q = indexedDB.deleteDatabase('tribune'); q.onsuccess = q.onerror = q.onblocked = () => r(); })); await p.reload(); await p.waitForSelector('#start, #go, [data-load]'); };
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(pathToFileURL(resolve('dist/test.html')).href);
await fresh(page);
await page.click('#start');
const sel = ['#tutook','#celebok','#lvnext:not([hidden])','#lvskip:not([hidden])','#ok','#n2go','[data-obj="0"]','[data-abo="1"]','#nclose','#closeSheet','#cmpclose','#clubclose','[data-ch]','#nd','#go'];
let json = null;
for (let i = 0; i < 5000 && !json; i++) {
  json = await page.evaluate(([sel, WEEK]) => {
    const G = window.__G(); if (!G) return null;
    G.opt.live = false;
    if ((G.week || 0) >= WEEK && !G.modal && !G.over) { const s = structuredClone(G); s.opt.live = true; s.saved = Date.now(); return JSON.stringify(s); }
    for (const s of sel) { const el = document.querySelector(s); if (el && !el.disabled) { el.click(); return null; } }
    document.querySelector('[data-tab="bureau"]')?.click(); return null;
  }, [sel, WEEK]);
}
await browser.close();
if (errors.length || !json) { console.log('ÉCHEC', { errors, trouvé: !!json }); process.exit(1); }
mkdirSync('tests/saves', { recursive: true });
writeFileSync(`tests/saves/${name}.json`, json);
console.log(`OK  tests/saves/${name}.json  (${Math.round(json.length / 1024)} Ko)`);
