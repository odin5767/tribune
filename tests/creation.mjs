// Test de l'écran de création (src/ui/Creation.svelte) dans le vrai navigateur : chaque réglage cliqué ou tapé doit
// se retrouver dans la partie créée (profil, couleurs, difficulté, blason, nom, ville, emplacement), et l'écran doit
// suivre (blason redessiné avec les initiales, boutons actifs). Une base de vrais joueurs est simulée (sans fichier CSV).
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
const json = f => JSON.parse(readFileSync(`data/${f}.json`, 'utf8'));
const { PROF, COLS } = json('club'), { DIV } = json('divisions');

const fresh = async p => { await p.evaluate(() => new Promise(r => { localStorage.clear(); const q = indexedDB.deleteDatabase('tribune'); q.onsuccess = q.onerror = q.onblocked = () => r(); })); await p.reload(); await p.waitForSelector('#start'); };
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const problems = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };

// 1. Club fictif
{
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(resolve('dist/test.html')).href); await fresh(page);
  await page.click('[data-prof="2"]'); await page.click('[data-col="5"]'); await page.click('[data-diff="0"]');
  await page.click('[data-cr="sh|3"]'); await page.click('[data-cr="jp|0"]'); await page.click('[data-slot="2"]');
  await page.fill('#nm', 'Stade Olympique Brévannes'); await page.fill('#ct', ' Brévannes ');
  const shown = await page.evaluate(() => ({ crest: document.querySelector('.top svg')?.outerHTML || '', on: [...document.querySelectorAll('button.on')].map(b => b.dataset.prof ?? b.dataset.col ?? b.dataset.diff ?? b.dataset.cr ?? b.dataset.slot) }));
  check(/>OB</.test(shown.crest), 'le blason ne montre pas les initiales du nom tapé (OB : « Stade » est ignoré)');
  for (const v of ['2', '5', '0', 'sh|3', 'jp|0']) check(shown.on.includes(v), `bouton ${v} non actif à l'écran`);
  await page.click('#start'); await page.waitForSelector('[data-tab="bureau"]');
  const g = await page.evaluate(() => { const G = window.__G(); return { name: G.club.name, city: G.club.city, c1: G.club.c1, cr: G.club.cr, diff: G.diff, cash: G.cash, slot2: !!window.__kv('tribune-slot-2'), slot1: !!window.__kv('tribune-slot-1')}; });
  const cols = COLS[5], cash2 = PROF[2].cash * DIV[0].dm;
  check(g.name === 'Stade Olympique Brévannes', `nom : ${g.name}`); check(g.city === 'Brévannes', `ville : « ${g.city} »`);
  check(g.c1 === cols[0], 'couleurs'); check(g.cr.sh === 3 && g.cr.jp === 0 && g.cr.pat === 1, `blason ${JSON.stringify(g.cr)}`);
  check(g.diff === 0, `difficulté ${g.diff}`); check(g.cash === cash2, `trésorerie du profil 2 : ${g.cash} au lieu de ${cash2}`);
  check(g.slot2 && !g.slot1, 'partie enregistrée ailleurs que dans l’emplacement 2');
  check(!errors.length, 'erreurs : ' + errors.join(' | '));
  // Recharger : la partie de l'emplacement 2 apparaît dans « Continuer une partie » après abandon de l'écran
  await page.reload(); await page.waitForSelector('[data-tab="bureau"]');
  check(await page.evaluate(() => window.__G()?.club.name) === 'Stade Olympique Brévannes', 'la partie ne reprend pas après rechargement');
  await page.close();
}
// 2. Base simulée : choix des championnats, du club de départ, puis « ne pas utiliser la base »
{
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(resolve('dist/test.html')).href); await fresh(page);
  await page.evaluate(() => { const s = window.__setup(); const pl = [];
    for (const [lg, clubs] of [['Ligue A', ['Alpha FC', 'Beta SC']], ['Ligue B', ['Gamma AC']], ['Ligue C', ['Delta US']]])
      for (const c of clubs) for (let i = 0; i < 16; i++) pl.push([`${c} ${i}`, c, lg, 25, 'ST', 60 + i % 10, 0, 0, '', 0]);
    Object.assign(s, { raw: pl, leagues: [['Ligue A', 32, 64], ['Ligue B', 16, 64], ['Ligue C', 16, 64]], m0: '', m1: '', m2: '', use: true, rc: '', st: 'Base de test' }); window.__render(); });
  await page.selectOption('#m2', 'Ligue A'); await page.selectOption('#m0', 'Ligue C');
  const opts = await page.$$eval('#rc option', o => o.map(x => x.textContent));
  check(JSON.stringify(opts) === JSON.stringify(['Mon club fictif (nom ci-dessus)', 'Alpha FC', 'Beta SC', 'Delta US']), 'clubs proposés : ' + opts.join(', '));
  await page.selectOption('#rc', 'Beta SC');
  check(await page.evaluate(() => window.__setup().rc) === 'Beta SC', 'club de départ non retenu');
  await page.selectOption('#m1', 'Ligue B');
  check(await page.evaluate(() => window.__setup().rc) === '', 'changer de championnat doit annuler le club de départ');
  check(await page.$eval('#rc', e => e.value) === '', 'la liste des clubs n’est pas revenue sur « Mon club fictif »');
  await page.uncheck('#usedb');
  check(await page.evaluate(() => window.__setup().use) === false && !(await page.$('#rc')), 'décocher « Utiliser ces données » doit masquer le club de départ');
  check(await page.$eval('#dbst', e => e.textContent) === 'Base de test', 'message de lecture du fichier');
  check(!errors.length, 'erreurs : ' + errors.join(' | '));
  await page.close();
}
await browser.close();
if (problems.length) { console.log('ÉCHEC  écran de création :\n  - ' + problems.join('\n  - ')); process.exit(1); }
console.log('OK : écran de création (réglages, emplacement, base simulée) repris dans la partie');
