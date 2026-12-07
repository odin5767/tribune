// Onglets passés en Svelte (src/ui/*.svelte) : à chaque étape d'une saison jouée dans le vrai navigateur, le HTML de chaque
// onglet doit être celui de son ancienne fonction de ui.js (gardée comme référence : bureau(), finances()…). Comparaison sur la
// structure : balises, attributs (triés), textes (espaces regroupés), état coché / désactivé ; commentaires de Svelte ignorés.
// Puis des situations rares, forcées, et les boutons des onglets cliqués.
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

/** Affiche l'onglet et le compare à son ancienne fonction ; renvoie la première différence ('' si identiques) et ce qui était montré */
const compare = tab => page.evaluate(tab => {
  window.__legacy.tab(tab); window.__render();
  const canon = root => {
    const out = [];
    const walk = n => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) { out.push('#' + c.textContent); continue; }
        if (c.nodeType !== 1) continue;
        const at = [...c.attributes].filter(a => !(a.name === 'class' && !a.value) && a.name !== 'checked' && a.name !== 'disabled' && !(a.name === 'value' && c.tagName === 'INPUT')
          && !(a.name === 'data-tab' && c.matches('.alerts button'))).map(a => a.name === 'style' ? `style=${c.style.cssText}` : `${a.name}=${a.value}`).sort();
        // style : tel que le lit le navigateur (« color:red » et « color: red; » sont le même style)
        if (c.tagName === 'INPUT') at.push('checked:' + c.checked, 'value:' + c.value);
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
  const ref = document.createElement('div'); ref.innerHTML = window.__legacy[tab]();
  const a = canon(ref), b = canon(main);
  let diff = '';
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  const G = window.__G();
  if (tab === 'finances') return { diff, seen: [G.fin.length ? 'historique' : '', (G.sea?.cash || []).length > 1 ? 'courbe' : 'sans-courbe', G.abo ? 'abonnés' : '',
    G.debt > 0 ? 'dette' : 'sans-dette', main.querySelector('#repay:not([disabled])') ? 'remboursable' : '', G.capRaise ? 'capital-levé' : '', G.dncg ? 'dncg' : '', G.inf && !G.inf.own ? 'loyer' : 'propriétaire'].filter(Boolean).map(x => 'finances:' + x) };
  return { diff, seen: [G.pending[0] ? (G.pending[0].out == null ? 'dossier-choix' : 'dossier-réponse') : '', main.querySelector('.vs') ? 'adversaire' : '', main.querySelector('.board') ? 'dernier-match' : 'infos',
    main.querySelector('.alerts') ? 'alertes' : 'rien', G.cal[G.ci]?.t || 'fin', G.opt.live ? 'direct' : 'sans-direct'].filter(Boolean) };
}, tab);
const TABS = ['bureau', 'finances'];
const check = async (where, tab) => { const c = await compare(tab); if (!c) return; n++; c.seen.forEach(s => seen.add(s)); if (c.diff) problems.push(`${where}, ${tab} : ${c.diff}`); };

const problems = [], seen = new Set();
let n = 0, stop = 'fin des 900 étapes';
for (let i = 0; i < 900; i++) {
  if (problems.length >= 3) { stop = 'trop de différences'; break; }
  // un pas sur trois : matchs en direct coupés ou remis (les deux états de la case)
  if (i % 3 === 0) await page.evaluate(i => { const G = window.__G(); if (G) { G.opt.live = i % 6 !== 0; window.__render(); } }, i);
  if (await page.$('main')) for (const t of TABS) await check(`étape ${i}`, t);
  await page.evaluate(() => { window.__legacy.tab('bureau'); window.__render(); });
  const hit = await page.evaluate(order => { for (const s of order) { const el = document.querySelector(s); if (el && !el.disabled) { el.click(); return s; } } return null; }, order);
  if (!hit) { stop = 'plus rien à cliquer : ' + await page.evaluate(() => [...document.querySelectorAll('.modal button, .ov button')].map(b => b.id || JSON.stringify(b.dataset)).join(' ')); break; }
  if (hit.startsWith('#lvskip')) await page.waitForTimeout(30);
  if (await page.evaluate(() => window.__G()?.season > 1 && window.__G()?.week > 3)) { stop = 'saison suivante commencée'; break; }
}
// Situations rares, forcées : date de coupe, soirée européenne, fin de saison, au-delà du calendrier
for (const t of ['C', 'E', 'END', 'après']) {
  const ok = await page.evaluate(t => { const G = window.__G(); if (!G) return false; G.modal = null;
    const i = t === 'après' ? G.cal.length : G.cal.findIndex(x => x.t === t); if (i < 0) return false;
    G.pending = []; G.ci = i; return true; }, t);
  if (!ok) continue;
  seen.add('forcé-' + t);
  for (const tab of TABS) await check(`situation forcée ${t}`, tab);
}
// Finances : situations forcées, puis les boutons et le prix du billet, cliqués dans l'onglet Svelte
const prep = code => page.evaluate(code => { const G = window.__G(); new Function('G', code)(G); window.__render(); }, code);
for (const [nom, code] of [['sans dette, DNCG, capital levé', 'G.debt=0;G.capRaise=1;G.dncg={ban:1,cap:2e6}'], ['propriétaire, sans abonnés', 'G.inf.own=true;G.abo=null;G.debt=1.2e6;G.cash=3e6'], ['début de saison, sans courbe', 'G.sea.cash=[G.cash]'],
  ['recruteurs salariés', 'G.scouts=[{id:"sc1",n:"Recruteur",sal:180000,lv:3,reg:null,wk:0},{id:"sc2",n:"Recruteur 2",sal:95000,lv:2,reg:null,wk:0}]']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`finances forcées (${nom})`, 'finances');
}
// Masse salariale chargée / produits autour du seuil de 80 % (rouge au-delà) : on ajuste les recettes de sponsors
for (const target of [79, 81, 84, 86]) {
  const got = await page.evaluate(target => {
    const G = window.__G(), ratio = () => +(/Masse salariale chargée \/ produits<\/span><span class="r[^"]*">(-?\d+) %/.exec(window.__legacy.finances()) || [])[1];
    let lo = 0, hi = 1e9;
    for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; G.sponsor = m; if (ratio() > target) lo = m; else hi = m; }
    G.sponsor = hi; window.__render(); return ratio();
  }, target);
  seen.add('ratio-' + got); await check(`ratio ${got} %`, 'finances');
}
await page.evaluate(() => { window.__G().capRaise = 0; window.__render(); });
await page.click('[data-tab="finances"]');
for (const [nom, act] of [['#loan', () => page.click('#loan')], ['#repay', () => page.click('#repay')], ['#capr', () => page.click('#capr')],
  ['prix', () => page.$eval('#pr', el => { el.value = '27'; el.dispatchEvent(new Event('input', { bubbles: true })); })]]) {
  const before = await page.evaluate(() => { const G = window.__G(); return { cash: G.cash, debt: G.debt, price: G.price, cap: !!G.capRaise }; });
  await act();
  const after = await page.evaluate(() => { const G = window.__G(); return { cash: G.cash, debt: G.debt, price: G.price, cap: !!G.capRaise, prv: document.querySelector('#prv').textContent }; });
  const changed = nom === '#loan' ? after.debt > before.debt : nom === '#repay' ? after.debt < before.debt : nom === '#capr' ? after.cap && !before.cap : after.price === 27 && after.prv === '27 €';
  if (!changed) problems.push(`bouton ${nom} sans effet : ${JSON.stringify([before, after])}`); else seen.add('clic-' + nom);
  await check(`après ${nom}`, 'finances');
}
await browser.close();
const need = ['dossier-choix', 'dossier-réponse', 'adversaire', 'dernier-match', 'alertes', 'direct', 'sans-direct', 'L', 'I', 'P', 'forcé-C', 'forcé-END', 'forcé-après',
  'finances:historique', 'finances:courbe', 'finances:sans-courbe', 'finances:abonnés', 'finances:dette', 'finances:sans-dette', 'finances:remboursable', 'finances:capital-levé', 'finances:dncg', 'finances:loyer', 'finances:propriétaire', 'ratio-79', 'ratio-81', 'ratio-84', 'ratio-86', 'forcé-recruteurs salariés',
  'clic-#loan', 'clic-#repay', 'clic-#capr', 'clic-prix'];
for (const s of need) if (!seen.has(s)) problems.push(`situation jamais vue : ${s}`);
if (errors.length) problems.push('erreurs : ' + errors.join(' | '));
if (n < 100) problems.push(`trop peu de comparaisons (${n})`);
if (problems.length) { console.log('ÉCHEC  onglets Svelte :\n  - ' + problems.join('\n  - ') + `\n  (vu sur ${n} étapes, graine ${SEED}, arrêt : ${stop} : ${[...seen].sort().join(', ')})`); process.exit(1); }
console.log(`OK : onglets Svelte (${TABS.join(', ')}) identiques aux anciens sur ${n} comparaisons (${[...seen].sort().join(', ')})`);
