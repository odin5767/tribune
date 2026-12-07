// Test rapide : lance une partie, joue 5 journées avec le match en direct, vérifie qu'il n'y a aucune erreur.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const fresh = async p => { await p.evaluate(() => new Promise(r => { localStorage.clear(); const q = indexedDB.deleteDatabase('tribune'); q.onsuccess = q.onerror = q.onblocked = () => r(); })); await p.reload(); await p.waitForSelector('#start, #go, [data-load]'); };
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(pathToFileURL(resolve('dist/index.html')).href);
await fresh(page);
await page.click('#start');
const order = ['#tutook','#celebok','#lvskip:not([hidden])','#lvnext:not([hidden])','#ok','#n2go','[data-obj="0"]','[data-abo="1"]','#nclose','#closeSheet','#cmpclose','#clubclose','[data-ch]','#nd','#go'];
let matches = 0;
for (let i = 0; i < 600 && matches < 5; i++) {
  const hit = await page.evaluate(order => { for (const s of order) { const el = document.querySelector(s);
      if (el && !el.disabled) { el.click(); return s; } }
    const t = document.querySelector('[data-tab="bureau"]'); if (t) { t.click(); return 'tab'; } return null; }, order);
  if (!hit) break;
  if (hit.startsWith('#lvnext')) matches++;
  await page.waitForTimeout(hit.startsWith('#lvskip') ? 50 : 0);
}
await page.screenshot({ path: 'dist/smoke.png' });
await browser.close();
if (errors.length || matches < 5) { console.log('ÉCHEC', { matches, errors }); process.exit(1); }
console.log(`OK : ${matches} matchs joués en direct, aucune erreur (capture : dist/smoke.png)`);
