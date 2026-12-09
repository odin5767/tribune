// Application installable (étape 4) dans le vrai navigateur, servie comme sur un site (http://127.0.0.1) depuis dist/ :
// manifeste complet et icônes servies, service worker inscrit et maître de la page, cache marqué de la version du jeu,
// puis le jeu se recharge hors ligne (écran de création, puis une partie lancée et sauvegardée) sans erreur.
// Ouvert comme fichier (dist/test.html), le jeu n'inscrit pas de service worker.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = resolve('dist', '.' + (path === '/' ? '/index.html' : path));
  if (!f.startsWith(resolve('dist')) || !existsSync(f) || f.endsWith('test.html')) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const URL0 = `http://127.0.0.1:${server.address().port}/`;
const problems = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };
// garde-fou : le test ne reste jamais bloqué
setTimeout(() => { console.log('ÉCHEC  application installable : délai dépassé (2 min)\n' + problems.map(p => '  - ' + p).join('\n')); process.exit(1); }, 120000).unref();
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
try {
  const ctx = await browser.newContext({ viewport: { width: 420, height: 860 } });
  // le réseau extérieur (polices Google, lecteur de CSV) n'est pas nécessaire : coupé pour que le test ne dépende de rien
  await ctx.route(u => !String(u).startsWith(URL0), r => r.abort());
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(URL0);
  await page.waitForSelector('#app *');

  // 1. Manifeste et icônes
  const man = await page.evaluate(async () => { const l = document.querySelector('link[rel=manifest]'); const r = await fetch(l.href); return r.ok ? r.json() : null; });
  check(man, 'manifeste introuvable');
  if (man) {
    for (const k of ['name', 'short_name', 'start_url', 'display', 'icons', 'theme_color', 'background_color']) check(man[k], `manifeste : « ${k} » manque`);
    check(man.display === 'standalone' && man.lang === 'fr', 'manifeste : affichage plein écran (standalone) et langue française attendus');
    for (const sz of ['192x192', '512x512']) check(man.icons.some(i => i.sizes === sz && i.type === 'image/png' && !i.purpose), `manifeste : icône ${sz} manquante`);
    check(man.icons.some(i => i.purpose === 'maskable'), 'manifeste : icône adaptable (maskable) manquante');
    for (const i of man.icons) {
      const dim = await page.evaluate(src => new Promise(ok => { const im = new Image(); im.onload = () => ok(`${im.naturalWidth}x${im.naturalHeight}`); im.onerror = () => ok(''); im.src = src; }), i.src);
      check(dim === i.sizes, `icône ${i.src} : ${dim || 'introuvable'} au lieu de ${i.sizes}`);
    }
  }
  check(await page.evaluate(() => !!document.querySelector('meta[name=theme-color]') && !!document.querySelector('link[rel=apple-touch-icon]')), 'couleur de thème ou icône Apple manquante');

  // 2. Service worker : inscrit, maître de la page, cache de la version du jeu rempli
  // (un fichier de la liste du service worker qui manque fait échouer son installation : il n'est jamais prêt, d'où le délai)
  const sw = await page.evaluate(async () => Promise.race([(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(ok => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }));
    const ks = await caches.keys(), c = await caches.open(ks.find(k => k.startsWith('tribune-')));
    return { ks, files: (await c.keys()).map(r => new URL(r.url).pathname) };
  })(), new Promise((_, ko) => setTimeout(() => ko(new Error('service worker pas installé au bout de 20 s (fichier de sa liste manquant ?)')), 20000))]));
  const ver = readFileSync('dist/sw.js', 'utf8').match(/const CACHE = '(tribune-[0-9a-f]{12})'/);
  check(ver && sw.ks.includes(ver[1]) && sw.ks.filter(k => k.startsWith('tribune-')).length === 1, `cache : ${sw.ks.join(', ')} (attendu : celui de la version, seul)`);
  for (const f of ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png']) check(sw.files.includes(f), `cache : ${f} manque`);

  // 3. Hors ligne : la page se recharge depuis le cache ; on lance une partie, elle est sauvegardée et revient au rechargement
  await ctx.setOffline(true);
  await page.reload(); await page.waitForSelector('#app *');
  check(await page.evaluate(() => !!document.querySelector('#nm')), 'hors ligne : l’écran de création ne s’affiche pas');
  await page.fill('#nm', 'Racing Club Hors-Ligne');
  await page.click('#start');
  await page.waitForSelector('header.top');
  await page.waitForFunction(() => !!document.querySelector('#tutook'));
  await page.click('#tutook');
  // la sauvegarde part en arrière-plan dans IndexedDB : on attend qu'elle y soit avant de recharger (sur une machine lente,
  // GitHub Actions, le rechargement arrivait avant l'écriture et la partie semblait perdue)
  await page.waitForFunction(() => new Promise(ok => { const q = indexedDB.open('tribune'); q.onerror = () => ok(false);
    q.onsuccess = () => { const db = q.result, r = db.transaction('kv').objectStore('kv').get('tribune-slot-' + (window.__legacy ? window.__legacy.slot() : 1));
      r.onsuccess = () => { db.close(); try { const g = JSON.parse(r.result || 'null'); ok(!!g && g.club.name === 'Racing Club Hors-Ligne' && g.tuto !== 1); } catch { ok(false); } }; r.onerror = () => { db.close(); ok(false); }; }; }),
    null, { timeout: 20000, polling: 200 }).catch(() => problems.push('hors ligne : la partie lancée n’est jamais enregistrée dans IndexedDB (20 s)'));
  await page.reload(); await page.waitForSelector('header.top');
  const vu = await page.evaluate(() => ({ h1: document.querySelector('header.top h1')?.textContent ?? null, tuto: !!document.querySelector('#tutook') }));
  check(vu.h1 === 'Racing Club Hors-Ligne' && !vu.tuto,
    `hors ligne : la partie lancée n’est pas retrouvée au rechargement (titre affiché : ${JSON.stringify(vu.h1)}, tutoriel ${vu.tuto ? 'réaffiché' : 'fini'})`);
  await ctx.setOffline(false);
  check(!errors.length, 'erreurs : ' + errors.join(' | '));
  await ctx.close();

  // 4. Ouvert comme fichier : pas de service worker (il n'y en a pas besoin, et le navigateur le refuserait)
  const p2 = await browser.newPage();
  await p2.goto(pathToFileURL(resolve('dist/test.html')).href); await p2.waitForSelector('#app *');
  check(await p2.evaluate(() => !navigator.serviceWorker || navigator.serviceWorker.controller === null), 'fichier : un service worker contrôle la page');
} catch (e) { problems.push(String(e.message || e).split('\n')[0]); }
await browser.close(); server.close();
if (problems.length) { console.log('ÉCHEC  application installable :\n' + problems.map(p => '  - ' + p).join('\n')); process.exit(1); }
console.log('OK : application installable (manifeste, icônes, service worker, cache de la version, jeu hors ligne et partie sauvegardée)');
