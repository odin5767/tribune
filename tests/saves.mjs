// Test des sauvegardes : charge chaque partie de tests/saves/ comme le ferait un joueur
// (ouverture du jeu avec la partie dans le navigateur), vérifie la migration puis joue 3 matchs en direct sans erreur.
// Les parties sont placées dans localStorage (ancien stockage) : le jeu doit les recopier dans IndexedDB, et après
// un rechargement reprendre la partie là où elle en était (et non la vieille copie restée dans localStorage).
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';

const files = readdirSync('tests/saves').filter(f => f.endsWith('.json')).sort();
// Chaque sauvegarde est testée dans l'emplacement 1 ; les v3 aussi sous l'ancienne clé « tribune-v3 »
const cases = files.flatMap(f => [{ f, key: 'tribune-slot-1' }, ...(f.startsWith('v3') ? [{ f, key: 'tribune-v3' }] : [])]);
const order = ['#tutook','#celebok','#lvskip:not([hidden])','#lvnext:not([hidden])','#ok','#n2go','[data-obj="0"]','[data-abo="1"]','#nclose','#closeSheet','#cmpclose','#clubclose','[data-ch]','#nd','#go'];

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let failed = 0;
for (const { f, key } of cases) {
  const raw = readFileSync(`tests/saves/${f}`, 'utf8'), old = JSON.parse(raw);
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(resolve('dist/test.html')).href);
  await page.evaluate(([key, raw]) => { localStorage.clear(); localStorage.setItem(key, raw); localStorage.setItem('tribune-cur', '1');
    // base IndexedDB vide : comme un joueur qui ouvre pour la première fois la version avec IndexedDB
    return new Promise(r => { const q = indexedDB.deleteDatabase('tribune'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); }, [key, raw]);
  await page.reload();
  // le jeu lit ses sauvegardes en arrière-plan (IndexedDB) avant d'afficher le premier écran
  await page.waitForFunction(() => document.querySelector('#go, [data-load], #start'), null, { timeout: 5000 }).catch(() => {});
  const problems = [];
  // Au démarrage, le jeu reprend tout seul la partie de l'emplacement courant ; sinon on clique « Reprendre »
  if (!await page.evaluate(() => !!window.__G()) && await page.$('[data-load="1"]')) await page.click('[data-load="1"]');
  {
    const g = await page.evaluate(() => { const G = window.__G(); return G && { v: G.v, club: G.club?.name, week: G.week, opt: !!G.opt, sea: !!G.sea }; });
    if (!g) problems.push('la partie ne se charge pas');
    else {
      if (g.v !== 4 || !g.opt || !g.sea) problems.push(`migration incomplète : ${JSON.stringify(g)}`);
      if (g.club !== old.club.name || g.week !== old.week) problems.push('club ou journée différents après chargement');
      let matches = 0;
      for (let i = 0; i < 600 && matches < 3; i++) {
        const hit = await page.evaluate(order => { for (const s of order) { const el = document.querySelector(s);
            if (el && !el.disabled) { el.click(); return s; } }
          const t = document.querySelector('[data-tab="bureau"]'); if (t) { t.click(); return 'tab'; } return null; }, order);
        if (!hit) break;
        if (hit.startsWith('#lvnext')) matches++;
        await page.waitForTimeout(hit.startsWith('#lvskip') ? 50 : 0);
      }
      const after = await page.evaluate(() => ({ week: window.__G()?.week, saved: JSON.parse(window.__kv('tribune-slot-1') || 'null')?.v }));
      if (matches < 3) problems.push(`seulement ${matches} match(s) joué(s)`);
      if (!(after.week > old.week)) problems.push(`la journée n’avance pas (${old.week} → ${after.week})`);
      if (after.saved !== 4) problems.push('la partie n’est pas réenregistrée au format v4');
      await page.waitForTimeout(200);   // écritures IndexedDB en arrière-plan
      await page.reload();
      await page.waitForFunction(() => document.querySelector('#go, [data-load], #start'), null, { timeout: 5000 }).catch(() => {});
      if (!await page.evaluate(() => !!window.__G()) && await page.$('[data-load="1"]')) await page.click('[data-load="1"]');
      const back = await page.evaluate(() => ({ week: window.__G()?.week, idb: window.__kv('tribune-idb') }));
      if (back.week !== after.week) problems.push(`après rechargement : journée ${back.week} au lieu de ${after.week} (IndexedDB)`);
      if (back.idb !== '1') problems.push('stockage IndexedDB non utilisé');
    }
  }
  if (errors.length) problems.push('erreurs JavaScript : ' + errors.slice(0, 3).join(' | '));
  await page.close();
  if (problems.length) { failed++; console.log(`ÉCHEC  ${f} (${key}) :\n  - ${problems.join('\n  - ')}`); }
  else console.log(`OK    ${f} (${key}) : chargée, migrée en v4, 3 matchs joués`);
}
await browser.close();
if (failed) process.exit(1);
