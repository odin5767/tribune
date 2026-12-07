// Onglet Bureau en Svelte (src/ui/Bureau.svelte) : à chaque étape d'une saison jouée dans le vrai navigateur, son HTML
// doit être celui de l'ancien bureau() de ui.js (gardé comme référence). Comparaison sur la structure : balises,
// attributs (triés), textes (espaces regroupés), état coché / désactivé ; les commentaires de Svelte sont ignorés.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

const raw = readFileSync('tests/saves/v4-ligue3-j10.json', 'utf8');
const order = ['#tutook', '#celebok', '#lvskip:not([hidden])', '#lvnext:not([hidden])', '#ok', '#n2go', '[data-obj="0"]', '[data-abo="1"]', '#nclose', '#closeSheet', '#cmpclose', '#clubclose', '[data-ch]', '#nd', '#go'];
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(pathToFileURL(resolve('dist/test.html')).href);
await page.evaluate(raw => new Promise(r => { localStorage.clear(); localStorage.setItem('tribune-slot-1', raw); localStorage.setItem('tribune-cur', '1'); const q = indexedDB.deleteDatabase('tribune'); q.onsuccess = q.onerror = q.onblocked = () => r(); }), raw);
await page.reload(); await page.waitForSelector('#go');
// hasard fixé : la même saison à chaque lancement
const SEED = +(process.env.SEED || 7);
await page.evaluate(seed => T.setRandom(T.srng(seed)), SEED);

/** Compare le Bureau affiché à l'ancien bureau() ; renvoie la première différence ('' si identiques) et ce qui était montré */
const compare = () => page.evaluate(() => {
  const canon = root => {
    const out = [];
    const walk = n => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) { out.push('#' + c.textContent); continue; }
        if (c.nodeType !== 1) continue;
        const at = [...c.attributes].filter(a => !(a.name === 'class' && !a.value) && a.name !== 'checked' && a.name !== 'disabled'
          && !(a.name === 'data-tab' && c.matches('.alerts button'))).map(a => `${a.name}=${a.value}`).sort();
        if (c.tagName === 'INPUT') at.push('checked:' + c.checked);
        if (c.tagName === 'BUTTON') at.push('disabled:' + c.disabled);
        out.push(`<${c.tagName} ${at.join(' ')}>`); walk(c); out.push(`</${c.tagName}>`);
      }
    };
    walk(root);
    // textes voisins réunis, espaces regroupés
    return out.join('\u0001').replace(/(?:\u0001?#)+/g, m => m).split('\u0001').reduce((a, x) => {
      if (x[0] === '#' && a.length && a[a.length - 1][0] === '#') a[a.length - 1] += x.slice(1); else a.push(x); return a;
    }, []).map(x => x[0] === '#' ? '#' + x.slice(1).replace(/\s+/g, ' ').trim() : x).filter(x => x !== '#');
  };
  const main = document.querySelector('main'); if (!main) return null;
  const ref = document.createElement('div'); ref.innerHTML = window.__legacy.bureau();
  // ce que montre l'ancien bureau() une fois inséré (cases cochées, boutons désactivés)
  const a = canon(ref), b = canon(main);
  let diff = '';
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  const G = window.__G();
  return { diff, seen: [G.pending[0] ? (G.pending[0].out == null ? 'dossier-choix' : 'dossier-réponse') : '', main.querySelector('.vs') ? 'adversaire' : '', main.querySelector('.board') ? 'dernier-match' : 'infos',
    main.querySelector('.alerts') ? 'alertes' : 'rien', G.cal[G.ci]?.t || 'fin', G.opt.live ? 'direct' : 'sans-direct'].filter(Boolean) };
});

const problems = [], seen = new Set();
let n = 0, stop = 'fin des 900 étapes';
for (let i = 0; i < 900 && problems.length < 3; i++) {
  // un pas sur trois : matchs en direct coupés ou remis (les deux états de la case)
  if (i % 3 === 0) await page.evaluate(i => { const G = window.__G(); if (G) { G.opt.live = i % 6 !== 0; window.__render(); } }, i);
  const r = await page.evaluate(() => { const t = document.querySelector('[data-tab="bureau"]:not(.on)'); if (t) { t.click(); return 'tab'; } return ''; });
  if (!r && await page.$('main')) { const c = await compare(); if (c) { n++; c.seen.forEach(s => seen.add(s)); if (c.diff) problems.push(`étape ${i} : ${c.diff}`); } }
  const hit = await page.evaluate(order => { for (const s of order) { const el = document.querySelector(s); if (el && !el.disabled) { el.click(); return s; } } return null; }, order);
  if (!hit) { stop = 'plus rien à cliquer : ' + await page.evaluate(() => [...document.querySelectorAll('.modal button, .ov button')].map(b => b.id || JSON.stringify(b.dataset)).join(' ')); break; }
  if (hit.startsWith('#lvskip')) await page.waitForTimeout(30);
  if (await page.evaluate(() => window.__G()?.season > 1 && window.__G()?.week > 3)) { stop = 'saison suivante commencée'; break; }
}
// Situations rares, forcées : date de coupe, soirée européenne, fin de saison, au-delà du calendrier
for (const t of ['C', 'E', 'END', 'après']) {
  const ok = await page.evaluate(t => { const G = window.__G(); if (!G) return false; G.modal = null;
    const i = t === 'après' ? G.cal.length : G.cal.findIndex(x => x.t === t); if (i < 0) return false;
    G.pending = []; G.ci = i; window.__legacy.tab('bureau'); window.__render(); return true; }, t);
  if (!ok) continue;
  const c = await compare(); n++; seen.add('forcé-' + t); c.seen.forEach(x => seen.add(x));
  if (c.diff) problems.push(`situation forcée ${t} : ${c.diff}`);
}
await browser.close();
const need = ['dossier-choix', 'dossier-réponse', 'adversaire', 'dernier-match', 'alertes', 'direct', 'sans-direct', 'L', 'I', 'P', 'forcé-C', 'forcé-END', 'forcé-après'];
for (const s of need) if (!seen.has(s)) problems.push(`situation jamais vue : ${s}`);
if (errors.length) problems.push('erreurs : ' + errors.join(' | '));
if (n < 50) problems.push(`trop peu de comparaisons (${n})`);
if (problems.length) { console.log('ÉCHEC  Bureau :\n  - ' + problems.join('\n  - ') + `\n  (vu sur ${n} étapes, graine ${SEED}, arrêt : ${stop} : ${[...seen].sort().join(', ')})`); process.exit(1); }
console.log(`OK : Bureau en Svelte identique à l'ancien sur ${n} étapes (${[...seen].sort().join(', ')})`);
