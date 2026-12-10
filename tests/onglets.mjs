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
// (beaucoup de graines finissent par le renvoi du président avant la fin de saison : le test ne fait que « Continuer »)
const SEED = +(process.env.SEED || 2);
await page.evaluate(seed => T.setRandom(T.srng(seed)), SEED);

/** Affiche l'onglet et le compare à son ancienne fonction ; renvoie la première différence ('' si identiques) et ce qui était montré */
const compare = tab => page.evaluate(tab => {
  // afficher un onglet ne doit rien changer à la partie (ni hasard ni modification)
  window.__render(); const g0 = JSON.stringify(window.__G()); window.__legacy.tab(tab); window.__render();
  if (JSON.stringify(window.__G()) !== g0) return { diff: 'afficher l’onglet a modifié la partie', seen: [] };
  const canon = root => {
    const out = [];
    const walk = n => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) { out.push('#' + c.textContent); continue; }
        if (c.nodeType !== 1) continue;
        const at = [...c.attributes].filter(a => !(a.name === 'class' && !a.value) && a.name !== 'checked' && a.name !== 'disabled' && !(a.name === 'value' && c.tagName === 'INPUT')
          && !(a.name.startsWith('data-') && c.tagName === 'BUTTON') && a.name !== 'data-l' && !(a.name === 'selected' && c.tagName === 'OPTION')).map(a => a.name === 'style' ? `style=${c.style.cssText}` : `${a.name}=${a.value}`).sort();
        // style : tel que le lit le navigateur (« color:red » et « color: red; » sont le même style)
        if (c.tagName === 'INPUT') at.push('checked:' + c.checked, 'value:' + c.value);
        if (c.tagName === 'BUTTON') at.push('disabled:' + c.disabled);
        // liste déroulante : l'option choisie (attribut « selected » de l'ancien HTML, propriété pour Svelte)
        if (c.tagName === 'OPTION') at.push('selected:' + c.selected);
        if (c.tagName === 'SELECT') at.push('value:' + c.value);
        // zone de texte : son contenu (texte de l'ancien HTML, propriété value pour Svelte)
        if (c.tagName === 'TEXTAREA') { at.push('value:' + c.value); out.push(`<${c.tagName} ${at.join(' ')}>`, `</${c.tagName}>`); continue; }
        out.push(`<${c.tagName} ${at.join(' ')}>`); walk(c); out.push(`</${c.tagName}>`);
      }
    };
    walk(root);
    // textes voisins réunis, espaces regroupés
    return out.join('\u0001').replace(/(?:\u0001?#)+/g, m => m).split('\u0001').reduce((a, x) => {
      if (x[0] === '#' && a.length && a[a.length - 1][0] === '#') a[a.length - 1] += x.slice(1); else a.push(x); return a;
    }, []).map(x => x[0] === '#' ? '#' + x.slice(1).replace(/\s+/g, ' ').trim() : x).filter(x => x !== '#');
  };
  window.__canon = canon;   // reprise par frame()
  const main = document.querySelector('main'); if (!main) return null;
  const ref = document.createElement('div'); ref.innerHTML = window.__legacy[tab]();
  const a = canon(ref), b = canon(main);
  let diff = '';
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  const G = window.__G();
  if (tab === 'saves') { const txt = main.textContent;
    return { diff, seen: [txt.includes('Vide') && 'vide', (txt.match(/saison \d/g) || []).length >= 2 && 'pleins', txt.includes('Confirmer la suppression') && 'confirmer', main.querySelector('#exptxt') && 'code',
      /saison \d{4}-\d{4}(?! ·)/.test(txt) && 'sans-date'].filter(Boolean).map(x => 'sauvegardes:' + x) }; }
  if (tab === 'histoire') { const txt = main.textContent;
    return { diff, seen: [G.club.motto ? 'devise' : 'sans-devise', (G.troph || []).length ? 'trophées' : 'sans-trophée', txt.includes('—') && 'record-vide', Object.keys(G.rec || {}).length && 'records',
      (G.legends || []).length ? 'légendes' : 'sans-légende', txt.includes('Hommage rendu') && 'hommage-rendu', txt.includes('Lui rendre hommage') && 'hommage-possible', txt.includes('Au club') && 'au-club',
      main.querySelectorAll('.tgrid .row').length >= 20 && 'classements-pleins', G.hist.length ? 'saisons' : 'première-saison', txt.includes('Buteur :') && 'buteur'].filter(Boolean).map(x => 'histoire:' + x) }; }
  if (tab === 'perso') { const tags = [...main.querySelectorAll('.npc .tag')].map(t => t.className), mem = [...main.querySelectorAll('.mem li')];
    return { diff, seen: [tags.some(c => c.includes('t-xi')) && 'allié', tags.some(c => c.includes('t-inj')) && 'ennemi', tags.some(c => c === 'tag ') && 'neutre', mem.length && 'souvenirs',
      main.textContent.includes('Pas encore d’histoire') && 'sans-souvenir', mem.some(l => l.className === 'hi') && 'souvenir-positif', mem.some(l => l.className === 'lo') && 'souvenir-négatif'].filter(Boolean).map(x => 'personnages:' + x) }; }
  if (tab === 'monde') return { diff, seen: [G.news.length ? 'nouvelles' : 'sans-nouvelle', G.news.length > 25 && 'plus-de-25', 'div-' + G.div].filter(Boolean).map(x => 'actualité:' + x) };
  if (tab === 'clubs') { const txt = main.textContent;
    return { diff, seen: [txt.includes(' · rival') ? 'rival' : 'sans-rival', main.querySelectorAll('.cards').length === 3 && 'trois-divisions'].filter(Boolean).map(x => 'clubs:' + x) }; }
  if (tab === 'classement') { const txt = main.textContent, rk = (G.sea && G.sea.rk) || [], lt = window.__legacy.ltabV() ?? G.div, T = [...main.querySelectorAll('main .panel:nth-child(2) tbody tr')];
    return { diff, seen: ['div-' + lt, 'rang-' + (rk.length > 1 ? 'n' : rk.length), G.po && G.po.res.length && 'play-offs', txt.includes('Entrée en lice') && 'coupe-vide', / qualifié/.test(txt) && 'coupe-qualifié', / éliminé(?! ou)/.test(txt) && 'coupe-éliminé',
      G.eu && (G.eu.alive ? 'europe-en-course' : 'europe-terminée'), (G.troph || []).length && 'trophées', G.titles === 1 && 'titre-1', G.titles > 1 && 'titres', G.cups === 1 && 'coupe-1', G.cups > 1 && 'coupes',
      txt.includes('Buteur :') && 'buteur', G.hist.some(h => !h.b) && 'saison-sans-buteur', !G.hist.length && 'première-saison', T.some(r => r.textContent.includes('Rival')) && 'rival',
      T.some(r => r.children[7].textContent === '—') && 'niveau-tiret', G.gone && T.some(r => Object.values(G.gone).some(c => r.textContent.includes(c.n))) && 'club-sorti'].filter(Boolean).map(x => 'compétitions:' + x) }; }
  if (tab === 'med') { const txt = main.textContent, inj = G.sq.filter(p => p.inj);
    return { diff, seen: [inj.length ? 'blessés' : 'aucun-blessé', inj.some(p => !p.spec && p.inj > 1) && 'spécialiste-possible', inj.some(p => p.spec) && 'vu-spécialiste', inj.some(p => p.inj === 1) && 'une-semaine',
      inj.some(p => !p.it) && 'blessure-sans-nom', txt.includes('Forme ') && 'fatigués', txt.includes('Tout le monde est frais') && 'frais', / 1 match sous/.test(txt) && 'fragile-un-match', /\d matchs sous/.test(txt) && 'fragile-matchs',
      txt.includes('Niveau max') && 'niveau-max', txt.includes('Niveau 1 :') && 'niveau-1', !G.injN && 'sans-compteur'].filter(Boolean).map(x => 'infirmerie:' + x) }; }
  if (tab === 'acad') { const txt = main.textContent;
    return { diff, seen: [G.acad.length ? 'jeunes' : 'vide', ...[...txt.matchAll(/U(\d+) · /g)].map(m => 'U' + m[1]), txt.includes('Dernière année') && 'dernière-année', 'centre-' + G.form,
      G.acad.length >= 6 + G.form * 3 && 'pleine', ...['GB', 'DEF', 'MIL', 'ATT'].filter(p => [...main.querySelectorAll('tbody td:first-child')].some(td => td.textContent === p))].filter(Boolean).map(x => 'académie:' + x) }; }
  if (tab === 'scout') { const txt = main.textContent, q = s => main.querySelector(s);
    return { diff, seen: [G.scouts.length ? 'recruteurs-' + G.scouts.length : 'aucun-recruteur', txt.includes('sans mission') && 'sans-mission', /dans 1 journée(?!s)/.test(txt) && 'une-journée', /dans [2-9] journées/.test(txt) && 'journées',
      ...G.scouts.filter(x => x.reg).map(x => 'zone-' + x.reg), G.scands && 'candidats', q('#scands[disabled]') && 'chercher-désactivé', q('.cards button[disabled]') && 'engager-désactivé',
      G.short.length ? 'rapports' : 'aucun-rapport', q('tbody button[disabled]:not(.ghost)') && 'négocier-désactivé', q('tbody button:not([disabled]):not(.ghost)') && 'négocier-actif',
      txt.includes('Mercato fermé') && 'fermé', G.short.some(x => x.wk === 19) && 'expire-1'].filter(Boolean).map(x => 'recrutement:' + x) }; }
  if (tab === 'recherche') { const txt = main.textContent, f = window.__legacy.srch({}), rows = [...main.querySelectorAll('tbody tr')];
    return { diff, seen: [txt.includes('Mercato fermé') ? 'fermé' : 'ouvert', rows.length ? 'joueurs' : 'aucun', rows.length === 40 && 'page-pleine', main.querySelector('#pgn') && 'page-suivante', main.querySelector('#pgp') && 'page-précédente',
      'tri-' + f.sort + (f.dir < 0 ? '-desc' : '-asc'), 'poste-' + f.pos, f.div !== 'all' && 'div-' + f.div, f.fin && 'fin-contrat', f.nat && 'nationalité', f.pmax && 'valeur-max', (f.amin > 16 || f.amax < 40) && 'âge', f.rmin && 'note-min',
      main.querySelector('#cmpgo') && 'comparer-' + window.__legacy.cmpN(), rows.some(r => r.children[5].textContent === 'libre') && 'libre', txt.includes('(étranger)') && 'étranger',
      txt.includes('✓ Comparé') && 'comparé', main.querySelector('td button[disabled]') && 'négocier-désactivé', main.querySelector('td button:not([disabled]):not(.lnk):not(.ghost)') && 'négocier-actif'].filter(Boolean).map(x => 'recherche:' + x) }; }
  if (tab === 'identite') { const on = main.querySelectorAll('button.on');
    return { diff, seen: [G.club.motto ? 'devise' : 'sans-devise', G.spons?.c?.maillot ? 'sponsor-maillot' : 'maillot-nu', main.querySelector('.sw button.on') ? 'couleurs-liste' : 'couleurs-hors-liste',
      ...['sh', 'pat', 'sym', 'jp'].map((k, j) => k + '-' + [...main.querySelectorAll('.chips')][j].querySelectorAll('button').length + '-' + [...[...main.querySelectorAll('.chips')][j].querySelectorAll('button')].findIndex(b => b.className === 'on')), on.length >= 4 && 'puces'].filter(Boolean).map(x => 'identite:' + x) }; }
  if (tab === 'tactique') { const txt = main.textContent, b = main.querySelector('.stybox .r b');
    return { diff, seen: [txt.includes('Grand tacticien') ? 'grand-tacticien' : txt.includes('Tacticien :') ? 'tacticien' : 'fidèle',
      b.classList.contains('ok') ? 'style-ok' : b.classList.contains('ko') ? 'style-ko' : 'style-moyen', txt.includes('lui convient') && 'convient', txt.includes('s’y prête mal') && 'prête-mal',
      txt.includes('Postes mal couverts') && 'trous', txt.includes('(vide)') && 'vide', txt.includes('Aucun remplaçant') && 'sans-remplaçant',
      /Blessé/.test(txt) && 'remplaçant-blessé', /Suspendu/.test(txt) && 'remplaçant-suspendu', 'f-' + G.coach.f].filter(Boolean).map(x => 'tactique:' + x) }; }
  if (tab === 'sponsors') { const txt = main.textContent, S_ = G.spons;
    return { diff, seen: [txt.includes('Libre') ? 'libre' : 'tout-signé', /Image risquée(?! :)/.test(txt) && 'risque-contrat', txt.includes('Image risquée :') && 'risque-offre',
      txt.includes('Plus aucune offre') && 'sans-offre', txt.includes('Concurrence déjà sollicitée') && 'concurrence-faite', txt.includes('Faire jouer la concurrence') && 'concurrence-possible',
      txt.includes('sur les ventes de la boutique') && 'part-boutique', txt.includes('par victoire') && 'prime-victoire', txt.includes('Prime de montée') && 'prime-montée',
      /(^|\D)1 saison(?!s)/.test(txt) && 'une-saison', S_.c.maillot && 'maillot-signé'].filter(Boolean).map(x => 'sponsors:' + x) }; }
  if (tab === 'stade') { const txt = main.textContent, q = s => !!main.querySelector(s);
    return { diff, seen: [txt.includes('respecte le cahier') ? 'licence-ok' : 'licence-ko', G.proj.length && 'chantiers', G.proj.length >= 2 && 'complet', /(^|\D)1 journée(?!s)/.test(txt) && 'une-journée',
      txt.includes('Travaux en cours') && 'travaux', txt.includes('Toit en cours') && 'toit', q('.trib.cov') && 'couverte', txt.includes('découverte') && 'découverte',
      txt.includes('Niveau maximum') && 'niveau-max', G.inf.own ? 'propriétaire' : 'loyer', !G.inf.own && (G.cash >= G.cap * 800 ? 'rachat-possible' : 'rachat-impossible')].filter(Boolean).map(x => 'stade:' + x) }; }
  if (tab === 'mercato') { const txt = main.textContent;
    return { diff, seen: [txt.includes('Mercato ouvert') ? 'ouvert' : 'fermé', txt.includes('Personne à ce poste') && 'marché-vide', txt.includes('Aucun joueur libre') ? 'aucun-libre' : 'libres',
      txt.includes('Interdiction DNCG') && 'dncg', txt.includes('Titulaire (') && 'titulaire', txt.includes('Concurrence') && 'concurrence', txt.includes('(étranger)') && 'étranger',
      /Très intéressé|Intéressé/.test(txt) && 'intéressé', /Réticent|Pas intéressé/.test(txt) && 'réticent', main.querySelector('td button[disabled]') && 'négocier-désactivé',
      main.querySelector('td button:not([disabled]):not(.lnk)') && 'négocier-actif'].filter(Boolean).map(x => 'mercato:' + x) }; }
  if (tab === 'club') { const q = sel => main.querySelector(sel) ? 1 : 0, txt = main.textContent;
    return { diff, seen: [q('.warn') && 'trous', main.querySelector('svg.spark') && 'courbe', txt.includes('Prolonger') && 'prolonger', txt.includes('Prêter') && 'prêter', G.sq.some(p => p.age === 23 && !p.loan) && txt.includes('Prêter') && 'mercato-prêt-23',
      txt.includes('Blessé ') && 'blessé', txt.includes('Suspendu') && 'suspendu', txt.includes('En vente') && 'en-vente', txt.includes('Imposé') && 'imposé',
      txt.includes('Fin de contrat') && 'fin-contrat', txt.includes('International') && 'international', /Prêtés/.test(txt) && 'prêtés', txt.includes('Renvoyer') && 'joueur-prêté',
      q('button.ghost[disabled]') && 'effectif-court', G.cands && 'candidats', G.coach.st.startsWith('Intérim') && 'intérim', G.coach.ps && G.coach.ps !== G.coach.sty && 'style-adapté',
      txt.includes('Buteur') && 'buteur', txt.includes('Meilleure moyenne') && 'moyenne'].filter(Boolean).map(x => 'effectif:' + x) }; }
  if (tab === 'finances') return { diff, seen: [G.fin.length ? 'historique' : '', (G.sea?.cash || []).length > 1 ? 'courbe' : 'sans-courbe', G.abo ? 'abonnés' : '',
    G.debt > 0 ? 'dette' : 'sans-dette', main.querySelector('#repay:not([disabled])') ? 'remboursable' : '', G.capRaise ? 'capital-levé' : '', G.dncg ? 'dncg' : '', G.inf && !G.inf.own ? 'loyer' : 'propriétaire'].filter(Boolean).map(x => 'finances:' + x) };
  return { diff, seen: [G.pending[0] ? (G.pending[0].out == null ? 'dossier-choix' : 'dossier-réponse') : '', G.pending[0]?.id === 'conf' ? 'dossier-conférence' : '', G.pending[0]?.id === 'grp' ? 'dossier-supporters' : '', G.pending[0]?.id === 'dl' ? 'dossier-dernier-jour' : '', G.pending[0]?.id === 'ag' ? 'dossier-assemblée' : '', main.querySelector('.vs') ? 'adversaire' : '', main.querySelector('.board') ? 'dernier-match' : 'infos',
    main.querySelector('.alerts') ? 'alertes' : 'rien', G.cal[G.ci]?.t || 'fin', G.opt.live ? 'direct' : 'sans-direct'].filter(Boolean) };
}, tab);
const TABS = ['bureau', 'finances', 'club', 'mercato', 'stade', 'sponsors', 'tactique', 'identite', 'recherche', 'scout', 'acad', 'med', 'classement', 'clubs', 'monde', 'perso', 'histoire', 'saves'];
/** Le cadre autour de l'onglet affiché (en-tête, menu, jauges et avertissements, classement à droite, pleine largeur), comparé aux
 *  morceaux de l'ancien shell() ; renvoie la première différence et ce qui était montré */
const frame = () => page.evaluate(() => {
  const canon = window.__canon, P = window.__legacy.cadre(), G = window.__G();
  const html = h => { const d = document.createElement('div'); d.innerHTML = h; return d; };
  const box = els => { const d = document.createElement('div'); els.forEach(e => d.appendChild(e.cloneNode(true))); return d; };
  const cont = document.querySelector('.content'), grid = cont.querySelector(':scope > .grid'), aside = grid.querySelector(':scope > aside');
  const parts = [['en-tête', html(P.head), box([...document.querySelectorAll('header.top')])], ['menu', html(P.nav), document.querySelector('nav.side')],
    ['jauges', html(P.top), box([...cont.children].filter(e => e !== grid))], ['classement', html(P.aside ?? ''), aside || document.createElement('div')]];
  let diff = grid.classList.contains('wide') !== !!P.wide2 ? `pleine largeur : ancien ${P.wide2}` : '';
  for (const [k, r, x] of parts) {
    if (diff) break;
    const a = canon(r), b = canon(x);
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `${k}, élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  }
  // la fenêtre du jeu (tutoriel, célébration, objectif, fin de saison, National 2, fin de mandat : ancien modalHTML())
  const xr = window.__legacy.modaleRef(), xo = document.querySelector('#tutook, #celebok, #ok, #n2go, #restart, [data-obj], [data-abo]')?.closest('.ov'), xt = xo ? xo.textContent : '';
  if (!diff && (xr || xo)) {
    const a = canon(html(xr)), b = canon(box(xo ? [xo] : []));
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `fenêtre, élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  }
  const xs = !xo ? [] : [xo.querySelector('#tutook') && 'tuto', xo.querySelector('#celebok') && 'célébration', xo.querySelector('[data-obj]') && 'objectif', xo.querySelector('[data-obj="2"]')?.textContent.startsWith('Podium') && 'podium',
    xo.querySelector('[data-abo]') && 'abonnements', xt.includes('Tu joues la') && 'europe', xo.querySelector('#ok') && 'bilan', xo.querySelector('#appeal') && 'appel', xo.querySelector('#n2go') && 'national-2',
    xt.includes('Fin de mandat') && 'fin', /Mandat : 1 saison[,.]/.test(xt) && 'une-saison', xt.includes(' titres') && 'titres', /1 titre[,.]/.test(xt) && 'un-titre', xt.includes('Coupes de France') && 'coupes', /1 Coupe de/.test(xt) && 'une-coupe']
    .filter(Boolean).map(x => 'fenêtre:' + x);
  // la fiche du joueur, si elle est ouverte (ancien sheetHTML(), avec ses conditions d'affichage)
  const fr = window.__legacy.fiche(), so = document.querySelector('.modal.sheet')?.parentElement, ft = so ? so.textContent : '';
  if (!diff && (fr || so)) {
    const a = canon(html(fr)), b = canon(box(so ? [so] : []));
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `fiche, élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  }
  // la négociation, si elle est ouverte (ancien negHTML(), avec ses conditions d'affichage)
  const nr = window.__legacy.nego(), no = document.querySelector('.modal[aria-label="Négociation"]')?.parentElement, nt = no ? no.textContent : '';
  if (!diff && (nr || no)) {
    const a = canon(html(nr)), b = canon(box(no ? [no] : []));
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `négociation, élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  }
  // la fiche d'un club, si elle est ouverte (ancien clubHTML(), avec ses conditions d'affichage)
  const cr = window.__legacy.clubFiche(), co = document.querySelector('#clubclose')?.closest('.ov'), ct = co ? co.textContent : '';
  if (!diff && (cr || co)) {
    const a = canon(html(cr)), b = canon(box(co ? [co] : []));
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `fiche club, élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  }
  const cs = !co ? [] : ['ouverte', ct.includes('ton rival') && 'rival', ct.includes('Prêté par toi') && 'prêté', ct.includes('Titulaire') && 'titulaire', 'div-' + (ct.includes('Ligue 1 ·') ? 2 : ct.includes('Ligue 2 ·') ? 1 : 0)]
    .filter(Boolean).map(x => 'fiche-club:' + x);
  // la comparaison, si elle est ouverte (ancien cmpHTML(), avec ses conditions d'affichage)
  const mr = window.__legacy.cmpFiche(), mo = document.querySelector('#cmpclose')?.closest('.ov'), mt = mo ? mo.textContent : '';
  if (!diff && (mr || mo)) {
    const a = canon(html(mr)), b = canon(box(mo ? [mo] : []));
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `comparaison, élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  }
  const ms = !mo ? [] : ['ouverte', [...mo.querySelectorAll('tbody tr td:nth-child(2)')].some(t => t.textContent.includes(' / ')) && 'attributs-différents',
    mo.querySelector('td.hi') && 'meilleur', [...mo.querySelectorAll('tbody tr')].some(r => r.children[0].className !== 'hi' && r.children[2].className !== 'hi' && /^\d+$/.test(r.children[0].textContent) && r.children[0].textContent === r.children[2].textContent && !/Âge|Contrat/.test(r.children[1].textContent)) && 'égalité',
    /\d ans?$/.test(mo.querySelector('tbody tr:last-child td').textContent) && mo.querySelector('tbody tr:last-child td').textContent.endsWith(' an') && 'un-an'].filter(Boolean).map(x => 'comparaison:' + x);
  const N = window.__legacy.negG();
  const ns = !no || !N ? [] : ['stage-' + N.stage, N.cid === 'ME' && 'prolongation', N.cid === 'FREE' && 'libre', N.cid === 'ABR' && 'étranger', N.nfs && N.stage === 'club' && 'hors-norme',
    N.inst && N.stage === 'club' && 'échelonné', N.tries && N.stage === 'club' && 'essai', N.msg && 'message', N.rival && N.stage !== 'done' && 'rival', nt.includes('Intérêt du joueur') && 'intérêt',
    nt.includes('(aussi ') && 'poste2', N.stage === 'done' && !nt.includes(' ans · note ') && 'fini-sans-joueur', N.stage === 'player' && 'durée-' + N.yrs].filter(Boolean).map(x => 'négo:' + x);
  const fs = !so ? ns.concat(cs, ms, xs) : [ft.includes('Dernières notes') ? 'nôtre' : 'autre', ft.includes('Titularisation imposée') && 'imposé', /Titulaire/.test(ft) && 'titulaire', ft.includes('En vente') && 'en-vente',
    /Blessé \d/.test(ft) && 'blessé', ft.includes('International') && 'international', ft.includes('formé au club') && 'formé', ft.includes('arrivé de') && 'arrivé', ft.includes(' · aussi ') && 'poste2',
    ft.includes(' · libre') && 'libre', ft.includes('Intérêt du joueur') && 'intérêt', so.querySelector('table') && 'historique', ft.includes('(rechute)') && 'rechute', ft.includes('Aucune blessure') && 'sans-blessure',
    so.querySelectorAll('.row').length === 8 && 'huit-blessures', ft.includes('ValeurPrêt') && 'prêt', ft.includes('Négocier') && 'négocier', ft.includes('Prolonger') && 'prolonger', ft.includes('Laisser le coach') && 'laisser',
    so.querySelector('[data-force]:disabled') && 'imposer-désactivé', ft.includes('Retirer de la liste') && 'retirer'].filter(Boolean).map(x => 'fiche:' + x).concat(ns, cs, ms, xs);
  const head = document.querySelector('header.top').textContent, warn = [...cont.querySelectorAll(':scope > .warn')].map(w => w.textContent).join(' ');
  return { diff, seen: [G.club.motto && 'devise', head.includes('Mercato ouvert') && 'mercato', warn.includes('Sauvegarde impossible') && 'erreur', G.dncg && (G.dncg.ban ? 'dncg-interdiction' : 'dncg'),
    [G.actio, G.supp, G.media, G.coach.conf].some(v => v < 25) && 'jauge-basse', aside && aside.querySelector('.tag') && 'rival', aside && 'division-' + G.div, !aside && 'pleine-largeur']
    .filter(Boolean).map(x => 'cadre:' + x).concat(fs) };
});
const check = async (where, tab) => { const c = await compare(tab); if (!c) return; n++; c.seen.forEach(s => seen.add(s)); if (c.diff) problems.push(`${where}, ${tab} : ${c.diff}`);
  const fr = await frame(); fr.seen.forEach(s => seen.add(s)); if (fr.diff) problems.push(`${where}, ${tab}, cadre : ${fr.diff}`); };

/** La fenêtre du match en direct, comparée à l'ancien liveHTML() dessiné par liveDraw() à la minute m (flash du but à part) */
const liveCmp = (m, skip) => page.evaluate(([m, skip]) => {
  const canon = window.__canon, ov = document.querySelector('.modal.live')?.parentElement;
  if (!ov) return { diff: 'pas de match en direct', seen: [] };
  const ref = document.createElement('div'); ref.innerHTML = window.__legacy.liveRef(m, skip);
  const box = document.createElement('div'); box.appendChild(ov.cloneNode(true));
  for (const r of [ref, box]) r.querySelector('#lgoal')?.remove();
  const a = canon(ref), b = canon(box);
  let diff = '';
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { diff = `minute ${m}, élément ${i} : ancien ${JSON.stringify(a[i])} / Svelte ${JSON.stringify(b[i])} (avant : ${JSON.stringify(a.slice(Math.max(0, i - 3), i))})`; break; }
  const Q = window.__legacy.liveQ(), L = Q[0], ev = L.evs.filter(e => e.m <= m), has = (t, me) => ev.some(e => e.t === t && (me == null || !!e.me === me));
  return { diff, seen: [L.home ? 'domicile' : 'extérieur', L.att ? 'spectateurs' : 'sans-spectateurs', m >= 90 && L.motm && 'homme-du-match', Q.length > 1 ? 'suivant' : 'continuer',
    has('goal', true) && 'but-pour', has('goal', false) && 'but-contre', has('yel') && 'carton', has('sub') && 'changement', has('chance') && 'occasion', (has('red') || has('inj')) && 'rouge-ou-blessure', L.mx && 'multiplex']
    .filter(Boolean).map(x => 'live:' + x) };
}, [m, skip]);
const liveCheck = async (where, m, skip) => { const c = await liveCmp(m, skip); n++; c.seen.forEach(x => seen.add(x)); if (c.diff) problems.push(`${where}, match en direct : ${c.diff}`); };
const liveRec = new Map();   // matchs vus en direct (par libellé), rejoués à la fin sur une horloge simulée
const problems = [], seen = new Set();
let n = 0, stop = 'fin des 900 étapes';
for (let i = 0; i < 900; i++) {
  if (problems.length >= 3) { stop = 'trop de différences'; break; }
  // un pas sur trois : matchs en direct coupés ou remis (les deux états de la case)
  if (i % 3 === 0) await page.evaluate(i => { const G = window.__G(); if (G) { G.opt.live = i % 6 !== 0; window.__render(); } }, i);
  // la dernière journée de championnat toujours en direct (multiplex)
  await page.evaluate(() => { const G = window.__G(), e = G && G.cal && G.cal[G.ci]; if (e && e.t === 'L' && e.r === G.fix[G.div].length - 1 && !G.opt.live) { G.opt.live = true; window.__render(); } });
  // la saison doit aller à son terme (dernière journée en multiplex) : pas de révocation en route (l'écran de renvoi est vérifié
  // plus bas, dans une situation forcée) ; l'ordre des clics n'étant pas tout à fait reproductible, la confiance peut s'effondrer
  await page.evaluate(() => { const G = window.__G(); if (G && !G.over && G.actio < 15) G.actio = 30; });
  if (await page.$('main')) for (const t of TABS) await check(`étape ${i}`, t);
  // match en direct arrêté au coup de sifflet demandé (le clic du pas précédent) : comparé à l'ancien, puis gardé pour la fin
  if (await page.$('.modal.live #lvnext:not([hidden])')) {
    await liveCheck(`étape ${i}`, 90, true);
    const L = await page.evaluate(() => JSON.stringify(window.__legacy.liveQ()[0])); if (liveRec.size < 40) liveRec.set(JSON.parse(L).label + liveRec.size, L);
  }
  await page.evaluate(() => { window.__legacy.tab('bureau'); window.__render(); });
  const hit = await page.evaluate(order => { for (const s of order) { const el = document.querySelector(s); if (el && !el.disabled) { el.click(); return s; } } return null; }, order);
  if (!hit) { stop = 'plus rien à cliquer : ' + await page.evaluate(() => [...document.querySelectorAll('.modal button, .ov button')].map(b => b.id || JSON.stringify(b.dataset)).join(' ') + (window.__G()?.over ? ' (partie finie : ' + window.__G().over + ', saison ' + window.__G().season + ')' : '')); break; }
  if (hit.startsWith('#lvskip')) await page.waitForTimeout(30);
  // (un dernier match en direct encore affiché, le multiplex quand la saison s'achève au même clic, est d'abord vérifié)
  if (await page.evaluate(() => window.__G()?.season > 1 && window.__G()?.week > 3 && !document.querySelector('.modal.live'))) { stop = 'saison suivante commencée'; break; }
}
// Situations rares, forcées : date de coupe, soirée européenne, fin de saison, au-delà du calendrier
for (const t of ['C', 'E', 'P', 'END', 'après']) {
  const ok = await page.evaluate(t => { const G = window.__G(); if (!G) return false; G.modal = null;
    const i = t === 'après' ? G.cal.length : G.cal.findIndex(x => x.t === t); if (i < 0) return false;
    G.pending = []; G.ci = i; return true; }, t);
  if (!ok) continue;
  seen.add('forcé-' + t);
  for (const tab of TABS) await check(`situation forcée ${t}`, tab);
}
// Finances : situations forcées, puis les boutons et le prix du billet, cliqués dans l'onglet Svelte
/** Ferme ce qui recouvre l'écran (match en direct, fenêtre de fin de saison, fiche, négociation) */
const clearOv = async () => { for (let k = 0; k < 40 && await page.$('.ov'); k++) await page.evaluate(order => { for (const s of order) { const el = document.querySelector(s); if (el && !el.disabled) { el.click(); return; } } const G = window.__G(); G.modal = null; window.__render(); }, ['#lvskip:not([hidden])', '#lvnext:not([hidden])', '#ok', '#nclose', '#closeSheet', '#cmpclose', '#clubclose', '#celebok', '#tutook']); };
const prep = code => page.evaluate(code => { const G = window.__G(); new Function('G', code)(G); window.__render(); }, code);
for (const [nom, code] of [['sans dette, DNCG, capital levé', 'G.debt=0;G.capRaise=1;G.dncg={ban:1,cap:2e6}'], ['propriétaire, sans abonnés', 'G.inf.own=true;G.abo=null;G.debt=1.2e6;G.cash=3e6'], ['début de saison, sans courbe', 'G.sea.cash=[G.cash]'],
  ['historique des saisons', 'G.fin=[{y:2026,d:"Ligue 3",r:5,rev:4.2e6,exp:3.9e6,tin:2e5,tout:6e5,att:4210},{y:2027,d:"Ligue 2",r:14,rev:1.6e7,exp:1.7e7,tin:1.1e6,tout:3e5,att:9120}]'],
  ['primes de match versées', 'G.sea.prim=184600'],
  ['recruteurs salariés', 'G.scouts=[{id:"sc1",n:"Recruteur",sal:180000,lv:3,reg:null,wk:0},{id:"sc2",n:"Recruteur 2",sal:95000,lv:2,reg:null,wk:0}]']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`finances forcées (${nom})`, 'finances');
}
// Masse salariale chargée / produits autour du seuil de 80 % (rouge au-delà) : on ajuste le salaire de l'entraîneur
for (const target of [79, 81, 84, 86]) {
  const got = await page.evaluate(target => {
    const G = window.__G(), ratio = () => +(/Masse salariale chargée \/ produits<\/span><span class="r[^"]*">(-?\d+) %/.exec(window.__legacy.finances()) || [])[1];
    const sal = G.coach.sal; let lo = 0, hi = 1e9;
    for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; G.coach.sal = m; if (ratio() < target) lo = m; else hi = m; }
    G.coach.sal = hi; window.__render(); const r = ratio(); return r;
  }, target);
  seen.add('ratio-' + got); await check(`ratio ${got} %`, 'finances');
}
await page.evaluate(() => { window.__G().capRaise = 0; window.__render(); });
await clearOv(); await page.click('[data-tab="finances"]');
for (const [nom, act] of [['#loan', () => page.click('#loan')], ['#repay', () => page.click('#repay')], ['#capr', () => page.click('#capr')],
  ['prix', () => page.$eval('#pr', el => { el.value = '27'; el.dispatchEvent(new Event('input', { bubbles: true })); })]]) {
  const before = await page.evaluate(() => { const G = window.__G(); return { cash: G.cash, debt: G.debt, price: G.price, cap: !!G.capRaise }; });
  await act();
  const after = await page.evaluate(() => { const G = window.__G(); return { cash: G.cash, debt: G.debt, price: G.price, cap: !!G.capRaise, prv: document.querySelector('#prv').textContent }; });
  const changed = nom === '#loan' ? after.debt > before.debt : nom === '#repay' ? after.debt < before.debt : nom === '#capr' ? after.cap && !before.cap : after.price === 27 && after.prv === '27 €';
  if (!changed) problems.push(`bouton ${nom} sans effet : ${JSON.stringify([before, after])}`); else seen.add('clic-' + nom);
  await check(`après ${nom}`, 'finances');
}
// Effectif : filtres par ligne, statuts rares forcés, puis les boutons cliqués dans l'onglet Svelte
for (const k of ['G', 'D', 'M', 'A', 'all']) { await page.evaluate(k => window.__legacy.flt(k), k); seen.add('filtre-' + k); await check(`filtre ${k}`, 'club'); }
for (const [nom, code] of [
  ['statuts', 'const q=G.sq;q[0].inj=3;q[1].sus=1;q[2].tl=1;q[3].ct=1;G.forced=q[4].id;q[5].loan=1;q[6].r=72'],
  // meilleure moyenne : 5 matchs minimum (4 matchs à 9,5 ne comptent pas)
  ['moyennes', 'const q=[...G.sq].sort((a,b)=>a.r-b.r);q[0].mj=4;q[0].nt=38;q[1].mj=5;q[1].nt=45'],
  // mercato ouvert : prêt possible jusqu'à 23 ans pour un remplaçant
  ['mercato ouvert, prêts', 'const hd=()=>document.querySelector("header").textContent.includes("Mercato ouvert");for(let i=0;i<G.cal.length;i++){G.ci=i;window.__render();if(hd())break}'
    + ';const q=[...G.sq].sort((a,b)=>a.r-b.r);q[0].age=23;q[1].age=24;q[2].age=22;q[0].loan=0;q[1].loan=0'],
  ['intérim, candidats', 'G.coach.st="Intérim (adjoint)";G.cands=null'],
  ['effectif court', 'window.__sq=G.sq;G.sq=G.sq.slice(0,16)']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`effectif forcé (${nom})`, 'club');
  if (nom === 'intérim, candidats') {
    await clearOv(); await page.click('[data-tab="club"]');
    // un seul tirage des candidats (le bouton était aussi traité par l’ancien gestionnaire de clics : deux tirages)
    const want = await page.evaluate(() => { const g = JSON.parse(JSON.stringify(window.__G())); T.setRandom(T.srng(91)); T.proposerEntraineurs(g); T.setRandom(T.srng(91)); return JSON.stringify(g.cands); });
    await page.click('#cands');
    if (await page.evaluate(w => JSON.stringify(window.__G().cands) === w, want)) seen.add('clic-#cands'); else problems.push('Chercher un entraîneur : candidats différents d’un seul tirage');
    await check('candidats affichés', 'club');
    const before = await page.evaluate(() => window.__G().coach.n);
    await page.click('.pc button');
    // le nouvel entraîneur : dans la partie, dans la sauvegarde et à l’écran tout de suite (l’ancien hire() sauvegardait et redessinait)
    if (await page.evaluate(b => { const G = window.__G(), sv = JSON.parse(window.__kv('tribune-slot-' + window.__legacy.slot()));
      return G.coach.n !== b && !G.cands && sv.coach.n === G.coach.n && !document.querySelector('main .pc button') && document.querySelector('main').textContent.includes(G.coach.n); }, before)) seen.add('clic-engager');
    else problems.push('Engager : entraîneur inchangé, pas sauvegardé ou pas affiché');
    await check('après engagement', 'club');
  }
}
// Boutons de la liste : filtre, fiche du joueur, prolonger, prêter, libérer (sur un effectif complet rechargé)
// effectif complet (en début de saison, les fins de contrat ont pu le vider sous 16 joueurs : « Libérer » serait désactivé)
await page.evaluate(() => { const G = window.__G(); G.sq = window.__sq; for (let k = 0; G.sq.length < 20; k++) G.sq.push({ ...G.sq[k], id: 'copie' + k, n: 'Copie ' + G.sq[k].n }); window.__render(); });
await clearOv(); await page.click('[data-tab="club"]');
await page.click('.chips button:nth-child(3)'); if (await page.evaluate(() => [...document.querySelectorAll('table.sq tbody tr')].length) > 0) seen.add('clic-filtre');
await check('après filtre', 'club');
await page.click('.chips button:nth-child(1)');
await page.click('table.sq .lnk'); if (await page.evaluate(() => !!document.querySelector('.ov'))) seen.add('clic-fiche'); else problems.push('le nom du joueur n’ouvre pas sa fiche');
await page.evaluate(() => { document.querySelector('#closeSheet')?.click(); });
const btnText = t => page.evaluateHandle(t => [...document.querySelectorAll('table.sq button')].find(b => b.textContent === t && !b.disabled) || null, t);
for (const [t, ok] of [['Prolonger', () => page.evaluate(() => !!document.querySelector('.ov'))], ['Prêter', () => page.evaluate(() => /Prêtés/.test(document.querySelector('main').textContent))],
  ['Libérer', null]]) {
  const cash0 = await page.evaluate(() => window.__G().cash);
  const h = await btnText(t), el = h.asElement(); if (!el) continue;
  const n0 = await page.evaluate(() => window.__G().sq.length);
  await el.click();
  // libérer : un joueur de moins et une indemnité payée (la moitié des salaires restants), pas un prêt
  const good = ok ? await ok() : await page.evaluate(([n0, cash0]) => window.__G().sq.length === n0 - 1 && window.__G().cash < cash0, [n0, cash0]);
  if (good) seen.add('clic-' + t); else problems.push(`bouton ${t} sans effet`);
  await page.evaluate(() => { document.querySelector('#nclose')?.click(); document.querySelector('#closeSheet')?.click(); });
  await check(`après ${t}`, 'club');
}
// Mercato : filtres, situations forcées (fenêtre ouverte, DNCG, effectif plein, sans joueurs libres), puis les clics
for (const k of ['G', 'D', 'M', 'A', 'all']) { await page.evaluate(k => window.__legacy.mflt(k), k); seen.add('mfiltre-' + k); await check(`filtre mercato ${k}`, 'mercato'); }
const openWin = 'const hd=()=>document.querySelector("header").textContent.includes("Mercato ouvert");for(let i=0;i<G.cal.length;i++){G.ci=i;window.__render();if(hd())break}';
for (const [nom, code] of [['mercato ouvert', openWin], ['interdiction DNCG', 'G.dncg={ban:1,cap:3e6}'], ['effectif à 31', 'window.__sq2=[...G.sq];while(G.sq.length<31)G.sq.push({...G.sq[0],id:"plein"+G.sq.length})'], ['effectif plein', 'while(G.sq.length<32)G.sq.push({...G.sq[0],id:"plein"+G.sq.length})'],
  ['sans joueurs libres', 'G.sq=window.__sq2;G.dncg=null;window.__free=G.free;G.free=[]']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`mercato forcé (${nom})`, 'mercato');
}
await prep('G.free=window.__free;' + openWin);
await clearOv(); await page.click('[data-tab="mercato"]');
await page.click('.chips button:nth-child(4)'); seen.add('clic-mfiltre'); await check('après filtre mercato', 'mercato');
await page.click('.chips button:nth-child(1)');
await page.click('table.mk .lnk'); if (await page.evaluate(() => !!document.querySelector('.ov'))) seen.add('clic-fiche-mercato'); else problems.push('Mercato : le nom du joueur n’ouvre pas sa fiche');
await clearOv();
const neg = await page.evaluateHandle(() => [...document.querySelectorAll('table.mk td button:not(.lnk)')].find(b => !b.disabled) || null);
if (neg.asElement()) { await neg.asElement().click(); if (await page.evaluate(() => /Négociation/.test(document.querySelector('.ov')?.textContent || ''))) seen.add('clic-négocier'); else problems.push('Négocier n’ouvre pas la négociation'); }
await clearOv(); await check('après négociation', 'mercato');
// Stade : situations forcées (chantiers, tribunes couvertes, licence non conforme, propriétaire, rachat possible, niveaux
// maximum), puis les boutons cliqués dans l'onglet Svelte (sur l'état de départ remis, avec de quoi payer)
await prep('window.__st0=JSON.parse(JSON.stringify({inf:G.inf,loges:G.loges,train:G.train,form:G.form,cap:G.cap,div:G.div}));G.modal=null');
for (const [nom, code] of [['agrandissement et toit', 'G.cash=5e6;G.inf.st.O.cov=false;G.proj=[{k:"ext",st:"N",seats:1000,w:10,tot:26},{k:"cov",st:"O",w:1,tot:16}]'],
  ['un chantier', 'G.proj=[{k:"pel",w:3,tot:8}]'],
  ['tribunes couvertes, licence non conforme', 'G.proj=[];for(const k of "NOES")G.inf.st[k].cov=true;G.div=1;G.cap=3000'],
  ['propriétaire', 'G.div=window.__st0.div;G.cap=window.__st0.cap;G.inf.own=true'], ['rachat possible', 'G.inf.own=false;G.cash=1e9'],
  ['niveaux maximum', 'const ITEMS='+JSON.stringify(JSON.parse(readFileSync('data/stade.json','utf8')).ITEMS)+';for(const k in ITEMS){const m=ITEMS[k].lv.length-1;if(k==="loge")G.loges=m;else if(k==="train")G.train=m;else if(k==="form")G.form=m;else G.inf.lvl[k]=m}']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`stade forcé (${nom})`, 'stade');
}
await prep('Object.assign(G,JSON.parse(JSON.stringify(window.__st0)));G.inf.st.O.cov=false;G.inf.own=false;G.cash=1e8;G.proj=[]');
await clearOv(); await page.click('[data-tab="stade"]');
// équipement : le dernier de la liste, et c'est bien son chantier qui démarre (nom de la carte) ; agrandir : la tribune Est
const ITEMS = JSON.parse(readFileSync('data/stade.json', 'utf8')).ITEMS;
for (const [nom, sel, ok] of [['équipement', '.cards .pc button', 'G.proj.some(p=>ITEMS[p.k]&&ITEMS[p.k].t===TITRE)'], ['agrandir', '.trib.stE .sb button:first-child', 'G.proj.some(p=>p.k==="ext"&&p.st==="E")'],
  ['couvrir', '.trib.stO .sb button:nth-child(2)', 'G.proj.length>=2&&G.proj.some(p=>p.k==="cov"&&p.st==="O")'], ['racheter', 'main .row button', 'G.inf.own']]) {
  const cash0 = await page.evaluate(() => window.__G().cash);
  if (nom === 'couvrir') await prep('G.proj=G.proj.slice(0,1)');
  const h = await page.evaluateHandle(sel => [...document.querySelectorAll(sel)].reverse().find(b => !b.disabled) || null, sel);
  if (!h.asElement()) { problems.push(`Stade : aucun bouton actif pour ${nom}`); continue; }
  const titre = await h.asElement().evaluate(b => b.closest('.pc')?.querySelector('b')?.textContent || '');
  await h.asElement().click();
  if (await page.evaluate(([ok, cash0, ITEMS, titre]) => new Function('G', 'ITEMS', 'TITRE', 'return ' + ok)(window.__G(), ITEMS, titre) && window.__G().cash < cash0, [ok, cash0, ITEMS, titre])) seen.add('clic-stade-' + nom); else problems.push(`Stade : bouton ${nom} sans effet`);
  await check(`après ${nom}`, 'stade');
}
// Sponsors : situations forcées (offres variées, sans offre, concurrence déjà sollicitée, tous les contrats signés), puis les
// boutons cliqués dans l'onglet Svelte : signer la 2e offre du 2e emplacement libre, faire jouer la concurrence
const OFF = 'const O=(p,a,y,x)=>({id:p+a,b:"Marque "+p+a,a:a*1e3,y,...x});';
for (const [nom, code] of [
  ['offres variées', OFF + 'G.spons.c={};G.spons.comp={dos:1};G.spons.off={maillot:[O("m",900,1,{risky:1,bon:{t:"win",v:5e3}}),O("m",700,3,{share:.05})],dos:[O("d",300,2,{bon:{t:"up",v:1e5}})],manche:[],short:[O("s",80,1,{})],equip:[O("e",400,4,{share:.08})],naming:[]}'],
  ['contrats variés', OFF + 'G.spons.c={maillot:O("m",900,1,{risky:1,bon:{t:"win",v:5e3}}),dos:O("d",300,3,{share:.05}),manche:O("c",100,2,{bon:{t:"up",v:1e5}}),short:O("s",80,1,{}),equip:O("e",400,4,{}),naming:O("n",600,5,{risky:1})};G.spons.comp={}']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`sponsors forcés (${nom})`, 'sponsors');
}
await prep(OFF + 'G.spons.c={};G.spons.comp={};G.spons.off={maillot:[O("m",900,1,{})],dos:[O("d",300,2,{}),O("d",350,3,{share:.05})],manche:[O("c",100,2,{})],short:[],equip:[],naming:[]}');
await clearOv(); await page.click('[data-tab="sponsors"]');
const sg = await page.$('main .panel:nth-of-type(3) .pc:nth-child(2) button'); if (sg) await sg.click();
if (sg && await page.evaluate(() => { const S_ = window.__G().spons; return S_.c.dos?.id === 'd350' && !S_.c.maillot && S_.off.dos.length === 0; })) seen.add('clic-signer'); else problems.push('Signer : mauvais contrat signé');
await check('après signature', 'sponsors');
const cc = await page.$('main .panel:nth-of-type(3) .next button');
if (cc) await cc.click();
if (cc && await page.evaluate(() => { const S_ = window.__G().spons; return !!S_.comp.manche && !S_.comp.maillot; })) seen.add('clic-concurrence'); else problems.push('Faire jouer la concurrence : mauvais emplacement');
await check('après mise en concurrence', 'sponsors');
// Tactique : chaque système avec chaque style (trois profils d'entraîneur tour à tour), remplaçants blessé et suspendu, onze
// incomplet sans remplaçant ; puis les clics (un joueur du terrain, un remplaçant : leur fiche s'ouvre)
await clearOv();
const FOOT = JSON.parse(readFileSync('data/football.json', 'utf8'));
await prep('window.__tq=[...G.sq];window.__tc={...G.coach}');
let tq = 0;
for (const f of Object.keys(FOOT.FS)) for (const s of Object.keys(FOOT.STYL)) {
  await prep(`G.coach.f=${JSON.stringify(f)};G.coach.sty=${JSON.stringify(s)};G.coach.ps=null;G.coach.tac=${[40, 60, 80][tq++ % 3]}`);
  await check(`tactique forcée (${f}, ${s})`, 'tactique');
}
for (const [nom, code] of [['remplaçants blessé et suspendu', 'G.coach={...window.__tc};const q=[...G.sq].sort((a,b)=>a.r-b.r);q[0].inj=2;q[1].sus=1'],
  ['onze incomplet, sans remplaçant', 'G.sq=G.sq.filter(p=>p.pos!=="G").slice(0,9).map(p=>({...p,inj:0,sus:0}))']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`tactique forcée (${nom})`, 'tactique');
}
// seuils : tactique de l'entraîneur 57/58 et 71/72 ; adéquation au style juste au-dessus de +0,15 et juste sous −0,15
// (attributs de tous les joueurs décalés d'un même écart, cherché par dichotomie sur la couleur de l'ancien écran)
await prep('G.sq=window.__tq;G.coach={...window.__tc}');
for (const t of [57, 58, 71, 72]) { await prep(`G.coach.tac=${t}`); seen.add('tactique-tac-' + t); await check(`tactique (entraîneur ${t} en tactique)`, 'tactique'); }
for (const want of ['ok', 'ko']) {
  const got = await page.evaluate(want => {
    const G = window.__G(), o0 = window.__o0 = G.sq.map(p => [...(p.o || [])]);
    const cls = d => { G.sq.forEach((p, i) => { if (p.o) p.o = o0[i].map(v => v + d); }); return (/<b class="(ok|ko|)">\d+\/100/.exec(window.__legacy.tactique()) || [])[1]; };
    let lo = -80, hi = 80;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (want === 'ok' ? cls(m) === 'ok' : cls(m) !== 'ko') hi = m; else lo = m; }
    const r = cls(want === 'ok' ? hi : lo); window.__render(); return r;
  }, want);
  seen.add('tactique-seuil-' + got); await check(`tactique (adéquation au seuil ${want})`, 'tactique');
  await page.evaluate(() => { window.__G().sq.forEach((p, i) => { if (p.o) p.o = window.__o0[i]; }); });
}
await prep('G.sq=window.__tq;G.coach={...window.__tc}');
await clearOv(); await page.click('[data-tab="tactique"]');
for (const [nom, sel, name] of [['terrain', '.pitch .pl:not(.off)', b => b.title.split(' : ')[1].split(' (')[0]], ['remplaçant', '.tgrid .lnk', b => b.textContent]]) {
  const h = await page.$$(sel), el = h[h.length - 1];
  if (!el) { problems.push(`Tactique : pas de bouton ${nom}`); continue; }
  const n = await el.evaluate(name);
  await el.click();
  if (await page.evaluate(n => (document.querySelector('.ov')?.textContent || '').includes(n), n)) seen.add('clic-tactique-' + nom); else problems.push(`Tactique : la fiche de ${n} ne s’ouvre pas (${nom})`);
  await clearOv(); await page.click('[data-tab="tactique"]');
}
await check('après les fiches', 'tactique');
// Identité : chaque choix du blason et du maillot, chaque jeu de couleurs, devise, maillot avec ou sans sponsor ; puis les
// gestes cliqués dans l'onglet Svelte (un motif, des couleurs, la devise saisie)
await clearOv();
const CLUB = JSON.parse(readFileSync('data/club.json', 'utf8'));
await prep('window.__id={...G.club,cr:{...G.club.cr}};window.__mai=G.spons.c.maillot');
for (const [key, n] of [['sh', 'SHN'], ['pat', 'PATN'], ['sym', 'SYMN'], ['jp', 'JPN']]) {
  for (let i = 0; i < 8; i++) {
    const ok = await page.evaluate(([key, i]) => { const G = window.__G(); G.club.cr = { ...G.club.cr, [key]: i }; window.__render(); return true; }, [key, i]);
    if (ok) await check(`identité forcée (${key} = ${i})`, 'identite');
  }
}
for (let i = 0; i < CLUB.COLS.length; i++) {
  await prep(`G.club.c1=${JSON.stringify(CLUB.COLS[i][0])};G.club.c2=${JSON.stringify(CLUB.COLS[i][1])};G.club.motto=${i % 2 ? '"Toujours debout"' : '""'}`);
  await check(`identité forcée (couleurs ${i})`, 'identite');
}
for (const [nom, code] of [['sans sponsor maillot', 'delete G.spons.c.maillot'], ['blason absent (vieille partie)', 'G.spons.c.maillot=window.__mai;delete G.club.cr'],
  ['blason incomplet (vieille partie)', 'G.club.cr={sh:2}'],
  ['couleurs hors liste (la première y est)', 'G.club.cr={...window.__id.cr};G.club.c1=' + JSON.stringify(CLUB.COLS[0][0]) + ';G.club.c2="#fedcba"']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`identité forcée (${nom})`, 'identite');
}
await prep('G.club={...window.__id,cr:{...window.__id.cr}};G.spons.c.maillot=window.__mai');
await clearOv(); await page.click('[data-tab="identite"]');
// le 3e motif du blason (2e rangée de puces), le 5e jeu de couleurs, puis la devise
await (await page.evaluateHandle(() => [...document.querySelectorAll('main .chips')][1].children[2])).asElement().click();
if (await page.evaluate(() => window.__G().club.cr.pat === 2 && [...document.querySelectorAll('main .chips')][1].children[2].className === 'on')) seen.add('clic-identité-motif'); else problems.push('Identité : le motif choisi n’est pas retenu');
await check('après le motif', 'identite');
await page.click('main .sw button:nth-child(5)');
if (await page.evaluate(c => window.__G().club.c1 === c[0] && window.__G().club.c2 === c[1], CLUB.COLS[4])) seen.add('clic-identité-couleurs'); else problems.push('Identité : les couleurs choisies ne sont pas retenues');
await check('après les couleurs', 'identite');
await page.fill('#motto', 'Jamais sans nos couleurs'); await page.press('#motto', 'Tab');
if (await page.evaluate(() => window.__G().club.motto === 'Jamais sans nos couleurs' && document.querySelector('header').textContent.includes('« Jamais sans nos couleurs »'))) seen.add('clic-identité-devise'); else problems.push('Identité : la devise n’est pas retenue');
await check('après la devise', 'identite');
// Recherche : chaque filtre, chaque tri dans les deux sens, pages, comparaison (1 puis 2 joueurs), mercato ouvert ou fermé,
// effectif plein ; puis les gestes dans l'onglet Svelte (listes, champs, case, en-têtes, pages, comparer, fiche, négocier)
await clearOv();
const SR0 = { pos: 'all', amin: 16, amax: 40, rmin: 0, pmax: 0, fin: false, nat: '', div: 'all', sort: 'r', dir: -1, page: 0 };
const srch = (o, where) => page.evaluate(([o, base]) => { window.__legacy.srch({ ...base, ...o }); window.__render(); }, [o, SR0]).then(() => check(where, 'recherche'));
const ROLES = Object.keys(FOOT.ROLES);
for (const pos of ['G', 'D', 'M', 'A', ...ROLES]) await srch({ pos }, `recherche (poste ${pos})`);
for (const div of ['2', '1', '0', '-1', '-2']) await srch({ div }, `recherche (championnat ${div})`);
for (const pmax of [1e5, 3e5, 1e6, 3e6, 1e7, 3e7]) await srch({ pmax }, `recherche (valeur max ${pmax})`);
for (const [nom, o] of [['fin de contrat', { fin: true }], ['nationalité', { nat: 'FRA' }], ['nationalité introuvable', { nat: 'zzz' }], ['âges', { amin: 21, amax: 24 }],
  ['âges impossibles', { amin: 30, amax: 20 }], ['note min', { rmin: 70 }], ['libres, valeur max', { div: '-1', pmax: 1e5 }], ['page 2', { page: 1 }], ['dernière page', { page: 9999 }]]) await srch(o, `recherche (${nom})`);
// la vraie dernière page (incomplète) : son numéro lu dans l'ancien écran
const last = await page.evaluate(base => { window.__legacy.srch(base); return +window.__legacy.recherche().match(/Page \d+ \/ (\d+)/)[1] - 1; }, SR0);
await srch({ page: last }, 'recherche (vraie dernière page)');
for (const sort of ['r', 'age', 'pe', 'val', 'w', 'ct']) for (const dir of [-1, 1]) await srch({ sort, dir }, `recherche (tri ${sort} ${dir})`);
// un nombre de joueurs multiple de 40 (note min et âge max cherchés) : la dernière page est pleine, sans « Page suivante »
const exact = await page.evaluate(base => {
  for (let amax = 40; amax >= 17; amax--) for (let rmin = 40; rmin < 90; rmin++) {
    window.__legacy.srch({ ...base, amax, rmin });
    const n = +window.__legacy.recherche().match(/([\d\s  ]+) joueurs trouvés/)[1].replace(/\D/g, '');
    if (n && n % 40 === 0) return { amax, rmin, page: n / 40 - 1 };
  }
  return null;
}, SR0);
if (exact) { seen.add('recherche-multiple-de-40'); await srch(exact, 'recherche (dernière page pleine)'); }
// comparaison : un joueur coché, puis deux (le second d'un autre club)
const pick = await page.evaluate(() => [...window.__legacy.recherche().matchAll(/data-cmp="([^"]+)"/g)].slice(0, 2).map(m => m[1].split('|')));
await page.evaluate(p => { window.__legacy.cmp([{ cid: p[0][0], id: p[0][1] }]); }, pick); await srch({}, 'recherche (un joueur à comparer)');
await page.evaluate(p => { window.__legacy.cmp(p.map(([cid, id]) => ({ cid, id }))); }, pick); await srch({}, 'recherche (deux joueurs à comparer)');
await page.evaluate(() => window.__legacy.cmp([]));
for (const [nom, code] of [['mercato ouvert', openWin], ['mercato ouvert, effectif plein', 'window.__sq3=[...G.sq];while(G.sq.length<32)G.sq.push({...G.sq[0],id:"plein"+G.sq.length})'],
  ['mercato ouvert, effectif à 31', 'G.sq=G.sq.slice(0,31)']]) {
  await prep(code); seen.add('forcé-' + nom); await srch({}, `recherche forcée (${nom})`);
}
await prep('G.sq=window.__sq3');
await page.evaluate(() => window.__legacy.srch({ page: 2 }));
await clearOv(); await page.click('[data-tab="recherche"]');
const SRV = () => page.evaluate(() => ({ ...window.__legacy.srch({}) }));
for (const [nom, act, ok] of [
  ['poste', () => page.selectOption('#f_pos', 'MC'), f => f.pos === 'MC' && f.page === 0],
  ['âge min', async () => { await page.fill('#f_amin', '20'); await page.press('#f_amin', 'Tab'); }, f => f.amin === 20],
  ['âge max', async () => { await page.fill('#f_amax', '33'); await page.press('#f_amax', 'Tab'); }, f => f.amax === 33],
  ['note min', async () => { await page.fill('#f_rmin', '50'); await page.press('#f_rmin', 'Tab'); }, f => f.rmin === 50],
  ['valeur max', () => page.selectOption('#f_pmax', '10000000'), f => f.pmax === 1e7],
  ['championnat', () => page.selectOption('#f_div', '-1'), f => f.div === '-1'],
  ['nationalité', async () => { await page.fill('#f_nat', 'a'); await page.press('#f_nat', 'Tab'); }, f => f.nat === 'a'],
  ['fin de contrat', () => page.check('#f_fin'), f => f.fin === true]]) {
  await act();
  const f = await SRV();
  if (ok(f)) seen.add('clic-recherche-' + nom); else problems.push(`Recherche : filtre ${nom} non retenu (${JSON.stringify(f)})`);
  await check(`après le filtre ${nom}`, 'recherche');
}
await page.evaluate(() => window.__legacy.srch({ pos: 'all', amin: 16, amax: 40, rmin: 0, pmax: 0, fin: false, nat: '', div: 'all' })); await page.evaluate(() => window.__render());
// en-tête « Âge » (3e colonne) : tri décroissant, puis croissant au second clic ; les pages
await page.click('main thead th:nth-child(3) button');
if ((await SRV()).sort === 'age' && (await SRV()).dir === -1) seen.add('clic-recherche-tri'); else problems.push('Recherche : tri par âge non retenu');
await page.click('main thead th:nth-child(3) button');
if ((await SRV()).dir === 1) seen.add('clic-recherche-tri-inverse'); else problems.push('Recherche : tri inversé non retenu');
await check('après le tri', 'recherche');
await page.click('#pgn'); if ((await SRV()).page === 1) seen.add('clic-recherche-page-suivante'); else problems.push('Recherche : page suivante');
await check('après page suivante', 'recherche');
await page.click('#pgp'); if ((await SRV()).page === 0) seen.add('clic-recherche-page-précédente'); else problems.push('Recherche : page précédente');
// comparer : les 2e, 3e puis 4e joueurs (le premier coché sort), la fenêtre de comparaison montre les deux derniers ; puis vider
const names = await page.evaluate(() => [...document.querySelectorAll('main tbody tr')].slice(2, 4).map(r => r.querySelector('.lnk').textContent));
for (const k of [2, 3]) await page.click(`main tbody tr:nth-child(${k}) td:last-child button.ghost`);
await check('après deux joueurs cochés', 'recherche');
await page.click('main tbody tr:nth-child(4) td:last-child button.ghost');
await check('après un troisième joueur coché', 'recherche');
await page.click('#cmpgo');
if (await page.evaluate(n => { const t = document.querySelector('.ov')?.textContent || ''; return n.every(x => t.includes(x)); }, names)) seen.add('clic-recherche-comparer'); else problems.push('Recherche : la comparaison ne montre pas les deux joueurs');
await clearOv(); await page.click('[data-tab="recherche"]');
await page.click('main tbody tr:nth-child(4) td:last-child button.ghost');
if (await page.evaluate(() => window.__legacy.cmpN() === 1)) seen.add('clic-recherche-décocher'); else problems.push('Recherche : décocher un joueur');
await page.click('#cmpclr'); if (await page.evaluate(() => window.__legacy.cmpN() === 0 && !document.querySelector('#cmpgo'))) seen.add('clic-recherche-vider'); else problems.push('Recherche : vider la comparaison');
await check('après vider', 'recherche');
const nm = await page.evaluate(() => document.querySelector('main tbody tr:nth-child(4) .lnk').textContent);
await page.click('main tbody tr:nth-child(4) .lnk');
if (await page.evaluate(n => (document.querySelector('.ov')?.textContent || '').includes(n), nm)) seen.add('clic-recherche-fiche'); else problems.push('Recherche : la fiche ne s’ouvre pas');
await clearOv(); await page.click('[data-tab="recherche"]');
const ng = await page.evaluateHandle(() => [...document.querySelectorAll('main tbody td:last-child button:not(.ghost)')].find(b => !b.disabled) || null);
if (ng.asElement()) { const who = await ng.asElement().evaluate(b => b.closest('tr').querySelector('.lnk').textContent); await ng.asElement().click();
  if (await page.evaluate(n => /Négociation/.test(document.querySelector('.ov')?.textContent || '') && document.querySelector('.ov').textContent.includes(n), who)) seen.add('clic-recherche-négocier'); else problems.push('Recherche : Négocier n’ouvre pas la bonne négociation'); }
await clearOv(); await check('après négociation', 'recherche');
// Recrutement : sans recruteur, recruteurs avec ou sans mission (chaque zone, 1 ou plusieurs journées avant le rapport),
// candidats (cellule complète ou non), rapports (joueur parti, mercato ouvert ou fermé) ; puis les gestes dans l'onglet Svelte
await clearOv();
const SC = 'const sc=(i,lv,reg,wk)=>({id:"rc"+i,n:"Recruteur "+i,sal:6e4+i*1e4,lv,reg,wk});'
  + 'const rp=(cid,p,wk,reg)=>({p,cid,club:G.clubs[cid].n,disc:.85,rl:p.r-3,rh:p.r+2,pl:p.pot-4,ph:p.pot+3,by:"Recruteur 1",lv:2,reg,wk});'
  + 'const c0=G.L[G.div].find(x=>x!=="ME"),c1=G.L[2].find(x=>x!=="ME");';
await prep('window.__sc0={scouts:G.scouts,scands:G.scands,short:G.short}');
for (const [nom, code] of [
  ['sans recruteur ni rapport', 'G.scouts=[];G.scands=null;G.short=[]'],
  ['candidats, cellule vide', 'G.scands=[{id:"k1",n:"Candidat Un",sal:5e4,lv:1},{id:"k2",n:"Candidat Deux",sal:9e4,lv:3},{id:"k3",n:"Candidat Trois",sal:2e5,lv:5}]'],
  ['recruteurs et rapports', SC + 'G.scands=null;G.scouts=[sc(1,1,null,0),sc(2,3,"af",1)];G.short=[rp(c0,G.clubs[c0].sq[2],0,"loc"),rp(c1,G.clubs[c1].sq[0],19,"af")]'],
  ['cellule complète', SC + 'G.scouts=[sc(1,1,"sa",2),sc(2,3,"ee",0),sc(3,5,"be",3)]'],
  ['cellule complète, candidats', 'G.scands=[{id:"k1",n:"Candidat Un",sal:5e4,lv:1}]'],
  ['rapport d’un joueur parti', SC + 'G.scands=null;const p={...G.clubs[c0].sq[3],id:"parti"};G.short=[rp(c0,p,5,"sa"),...G.short]'],
  ['mercato fermé', 'const hd=()=>document.querySelector("header").textContent.includes("Mercato ouvert");for(let i=0;i<G.cal.length;i++){G.ci=i;window.__render();if(!hd())break}'],
  ['mercato ouvert', openWin]]) {
  await prep(code); seen.add('forcé-' + nom); await check(`recrutement forcé (${nom})`, 'scout');
}
await prep(SC + 'G.scands=null;G.scouts=[sc(1,2,null,0),sc(2,4,"loc",1)];G.short=[rp(c0,G.clubs[c0].sq[2],0,"loc"),rp(c0,G.clubs[c0].sq[5],3,"loc"),rp(c1,G.clubs[c1].sq[1],7,"af")];G.cash=1e8');
await clearOv(); await page.click('[data-tab="scout"]');
await page.click('#scands');
if (await page.evaluate(() => (window.__G().scands || []).length === 3 && document.querySelectorAll('main .cards .pc').length === 3)) seen.add('clic-recrutement-chercher'); else problems.push('Recrutement : pas de candidats');
await check('après chercher', 'scout');
const cn = await page.evaluate(() => window.__G().scands[1].n);
await page.click('main .cards .pc:nth-child(2) button');
if (await page.evaluate(n => { const G = window.__G(); return G.scouts.length === 3 && G.scouts[2].n === n && !G.scands; }, cn)) seen.add('clic-recrutement-engager'); else problems.push('Recrutement : mauvais candidat engagé');
await check('après engager', 'scout');
await page.selectOption('main .row:nth-of-type(1) select', 'sa');
// la zone est retenue et sauvegardée (emplacement en cours)
if (await page.evaluate(() => window.__G().scouts[0].reg === 'sa' && JSON.parse(window.__kv('tribune-slot-' + (+window.__kv('tribune-cur') || 1))).scouts[0].reg === 'sa')) seen.add('clic-recrutement-zone'); else problems.push('Recrutement : zone non retenue');
await check('après la zone', 'scout');
await page.click('main .row:nth-of-type(2) button.ghost');
if (await page.evaluate(() => { const G = window.__G(); return G.scouts.length === 2 && !G.scouts.some(s => s.id === 'rc2'); })) seen.add('clic-recrutement-renvoyer'); else problems.push('Recrutement : mauvais recruteur renvoyé');
await check('après renvoyer', 'scout');
const gone = await page.evaluate(() => window.__G().short[1].p.id);
await page.click('main tbody tr:nth-child(2) button.ghost');
if (await page.evaluate(id => { const G = window.__G(); return G.short.length === 2 && !G.short.some(x => x.p.id === id); }, gone)) seen.add('clic-recrutement-écarter'); else problems.push('Recrutement : mauvais rapport écarté');
await check('après écarter', 'scout');
const who = await page.evaluate(() => window.__G().short[1].p.n);
await page.click('main tbody tr:nth-child(2) button:not(.ghost)');
if (await page.evaluate(n => /Négociation/.test(document.querySelector('.ov')?.textContent || '') && document.querySelector('.ov').textContent.includes(n), who)) seen.add('clic-recrutement-négocier'); else problems.push('Recrutement : Négocier n’ouvre pas la bonne négociation');
await clearOv(); await check('après négociation', 'scout');
await prep('Object.assign(G,window.__sc0)');
// Académie : vide, chaque âge de 10 à 16 ans, chaque poste, notes égales (ordre gardé), talents extrêmes, centre de niveau 0 à 3,
// académie pleine ; puis les gestes dans l'onglet Svelte (contrat pro du 2e U17, libérer un jeune)
await clearOv();
const KID = 'const K=(i,age,pos,r,pot,off)=>({id:"j"+i,n:"Jeune "+i,pos,age,r,pot,off,nat:"France"});';
await prep('window.__ac0={acad:G.acad,form:G.form}');
for (const [nom, code] of [
  ['académie vide', 'G.acad=[]'],
  ['tous les âges', KID + 'G.acad=[10,11,12,13,14,15,16].flatMap((a,i)=>[K(2*i,a,"GDMA"[i%4],20+a*2,60+i,i%2?0:1),K(2*i+1,a,"GDMA"[(i+1)%4],30+a,70-i,.5)])'],
  ['notes égales, talents extrêmes', KID + 'G.acad=[K(1,16,"M",40,92,0),K(2,16,"A",40,35,1),K(3,16,"D",55,80,.5),K(4,12,"G",12,50,.3)]'],
  ['centre niveau 0', 'G.form=0'], ['centre niveau 1', 'G.form=1'], ['centre niveau 2', 'G.form=2'], ['centre niveau 3', 'G.form=3'],
  ['académie pleine', KID + 'G.acad=Array.from({length:6+G.form*3},(_,i)=>K(i,10+i%7,"GDMA"[i%4],25+i,55+i,.4))']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`académie forcée (${nom})`, 'acad');
}
await prep(KID + 'G.form=window.__ac0.form;G.acad=[K(1,16,"M",48,70,.5),K(2,16,"A",44,75,.5),K(3,14,"D",30,66,.5),K(4,11,"G",20,60,.5)]');
await clearOv(); await page.click('[data-tab="acad"]');
// le 2e U17 (j2) : contrat pro, il rejoint l'effectif
const nsq = await page.evaluate(() => window.__G().sq.length);
const pro = await page.$('main tbody tr:has(b:text-is("Jeune 2")) button:not(.ghost)'); if (pro) await pro.click();
// il rejoint l'effectif, et c'est sauvegardé
if (pro && await page.evaluate(n => { const G = window.__G(), sv = JSON.parse(window.__kv('tribune-slot-' + (+window.__kv('tribune-cur') || 1)));
  return G.sq.length === n + 1 && G.sq.some(p => p.n === 'Jeune 2') && !G.acad.some(k => k.id === 'j2') && G.acad.some(k => k.id === 'j1') && sv.sq.some(p => p.n === 'Jeune 2'); }, nsq)) seen.add('clic-académie-contrat'); else problems.push('Académie : contrat pro au mauvais jeune');
await check('après contrat pro', 'acad');
// libérer le jeune de 14 ans (j3)
await page.click('main tbody tr:has(b:text-is("Jeune 3")) button.ghost');
if (await page.evaluate(n => { const G = window.__G(); return G.acad.length === 2 && !G.acad.some(k => k.id === 'j3') && G.sq.length === n + 1 && !G.sq.some(p => p.n === 'Jeune 3'); }, nsq)) seen.add('clic-académie-libérer'); else problems.push('Académie : mauvais jeune libéré');
await check('après libérer', 'acad');
await prep('G.acad=window.__ac0.acad;G.form=window.__ac0.form');
// Infirmerie : chaque niveau du médecin et des kinés, blessés variés (1 semaine, plusieurs, déjà vu par un spécialiste, sans
// nom de blessure), fatigue au seuil de 75 %, retours fragiles (1 ou plusieurs matchs), tout le monde frais ; puis les gestes
await clearOv();
await prep('window.__md0={med:{...G.med},injN:G.injN,sq:G.sq.map(p=>({...p}))}');
for (const [d, k] of [[0, 0], [1, 2], [2, 3], [3, 1], [3, 3]]) { await prep(`G.med={...G.med,doc:${d},kine:${k}}`); seen.add(`infirmerie-staff-${d}-${k}`); await check(`infirmerie forcée (médecin ${d}, kinés ${k})`, 'med'); }
const CLEAN = 'G.sq=window.__md0.sq.map(p=>({...p,inj:0,fr:0,fit:95,spec:0,it:undefined}));';
for (const [nom, code] of [
  ['tout le monde frais, aucun blessé', CLEAN + 'delete G.injN'],
  ['blessés variés', CLEAN + 'const q=G.sq;q[0].inj=1;q[0].it="Entorse";q[1].inj=4;q[1].it="Déchirure";q[2].inj=6;q[2].spec=1;q[2].it="Fracture";q[3].inj=2;q[3].fit=40;G.injN=7'],
  ['fatigue au seuil', CLEAN + 'const q=G.sq;q[4].fit=74.6;q[5].fit=75;q[6].fit=74.4;q[7].fit=12'],
  ['retours fragiles', CLEAN + 'const q=G.sq;q[8].fr=1;q[8].rk=.126;q[9].fr=3;q[9].rk=.3;q[9].fit=60;q[10].fr=2;q[10].rk=.05;q[10].inj=2;G.injN=0'],
  ['retours fragiles sans fatigue', CLEAN + 'G.sq[8].fr=2;G.sq[8].rk=.2'],
  // salaires du staff et prix du spécialiste selon la division (coefficient 1 en Ligue 3)
  ['Ligue 2, un blessé', CLEAN + 'window.__div=G.div;G.div=1;G.med={doc:0,kine:2};G.sq[1].inj=3'], ['Ligue 1, un blessé', 'G.div=0;G.med={doc:2,kine:1}']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`infirmerie forcée (${nom})`, 'med');
}
await prep(CLEAN + 'G.div=window.__div;G.med={doc:1,kine:1};const q=G.sq;q[1].inj=4;q[2].inj=3;q[3].inj=5;q[3].spec=1;G.cash=1e8');
await clearOv(); await page.click('[data-tab="med"]');
// kinés (2e ligne du staff) : un niveau de plus, payé ; le médecin ne bouge pas
let c0 = await page.evaluate(() => window.__G().cash);
await page.click('main .panel:first-child .row:nth-child(3) button');
if (await page.evaluate(c0 => { const G = window.__G(); return G.med.kine === 2 && G.med.doc === 1 && G.cash < c0; }, c0)) seen.add('clic-infirmerie-kinés'); else problems.push('Infirmerie : mauvais niveau amélioré');
await check('après les kinés', 'med');
// spécialiste pour le 2e blessé (q[2]) : lui seul, payé et sauvegardé
const sid = await page.evaluate(() => window.__G().sq[2].id);
c0 = await page.evaluate(() => window.__G().cash);
const sp = await page.$$('main .panel:nth-child(2) .row button.ghost'); if (sp[1]) await sp[1].click();
if (sp[1] && await page.evaluate(([sid, c0]) => { const G = window.__G(), sv = JSON.parse(window.__kv('tribune-slot-' + (+window.__kv('tribune-cur') || 1)));
  return G.sq.find(p => p.id === sid).spec && !G.sq[1].spec && G.cash < c0 && sv.sq.find(p => p.id === sid).spec; }, [sid, c0])) seen.add('clic-infirmerie-spécialiste'); else problems.push('Infirmerie : spécialiste pour le mauvais joueur');
await check('après le spécialiste', 'med');
// nom d'un blessé : sa fiche
const bn = await page.evaluate(() => document.querySelectorAll('main .panel:nth-child(2) .lnk')[2].textContent);
await (await page.$$('main .panel:nth-child(2) .lnk'))[2].click();
if (await page.evaluate(n => (document.querySelector('.ov')?.textContent || '').includes(n), bn)) seen.add('clic-infirmerie-fiche'); else problems.push('Infirmerie : la fiche ne s’ouvre pas');
await clearOv();
await prep('G.med=window.__md0.med;G.injN=window.__md0.injN;G.sq=window.__md0.sq');
// Compétitions : chaque division affichée, rang (aucun, un seul, plusieurs), play-offs, Coupe de France (vide dans chaque
// division, qualifié, éliminé), Europe (en course ou non), palmarès (trophées, titres et coupes au singulier et au pluriel,
// saisons avec ou sans buteur), rival, club sorti du monde ; puis le choix de la division cliqué dans l'onglet Svelte
await clearOv();
await prep('window.__cp0=JSON.parse(JSON.stringify({sea:G.sea,po:G.po,cup:G.cup,eu:G.eu,troph:G.troph,titles:G.titles,cups:G.cups,hist:G.hist,rival:G.rival,gone:G.gone,div:G.div,clubs:Object.keys(G.clubs)}))');
for (const d of [0, 1, 2, null]) { await page.evaluate(d => window.__legacy.ltab(d), d); seen.add('compétitions-ltab-' + d); await check(`compétitions (division ${d})`, 'classement'); }
for (const [nom, code] of [
  ['vierge', 'G.sea.rk=[];G.po=null;G.cup.hist=[];G.eu=null;G.troph=[];G.titles=0;G.cups=0;G.hist=[];G.rival=null'],
  ['play-offs sans résultat', 'G.po={res:[]}'], ['coupe vide en Ligue 2', 'G.div=1'], ['coupe vide en Ligue 1', 'G.div=0'],
  ['un seul rang', 'G.div=window.__cp0.div;G.sea.rk=[7]'],
  ['saison chargée', 'G.sea.rk=[9,4,1,3,12];G.po={res:["Play-offs : FC A 2-1 FC B","Barrage : FC C 0-0 FC D (t.a.b.)"]};G.cup.hist=[{k:0,opp:"FC A",us:3,th:1,won:1},{k:3,opp:"FC B",us:0,th:2,won:0}]'
    + ';G.eu={comp:"LE",pts:7,alive:1,hist:[{k:"",opp:"Ajax",us:2,th:2},{k:"8es",opp:"Porto",us:1,th:0}]};G.troph=[{ic:"league",t:"Champion de France",y:"2027"},{ic:"cup",t:"Coupe de France",y:"2028"}]'
    + ';G.titles=1;G.cups=1;G.hist=[{y:2026,d:"Ligue 3",r:2,b:"Jean Test"},{y:2027,d:"Ligue 2",r:11}];G.rival=Object.keys(G.clubs).find(k=>G.clubs[k].div===G.div)'],
  ['Europe terminée, palmarès au pluriel', 'G.eu={comp:"LDC",pts:3,alive:0,hist:[]};G.titles=2;G.cups=3'],
  ['Ligue Conférence', 'G.eu={comp:"LC",pts:0,alive:1,hist:[]}'],
  // un club de notre division sorti du monde (gardé dans G.gone), un autre sans trace (niveau « — »)
  ['club sorti du monde', 'const ids=G.L[G.div].filter(x=>x!=="ME");G.gone={[ids[0]]:{n:G.clubs[ids[0]].n,s:61.4}};window.__gc=[ids[0],G.clubs[ids[0]],ids[1],G.clubs[ids[1]]];delete G.clubs[ids[0]];delete G.clubs[ids[1]]']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`compétitions forcées (${nom})`, 'classement');
}
await prep('const c=window.__gc;G.clubs[c[0]]=c[1];G.clubs[c[2]]=c[3];const o=window.__cp0;Object.assign(G,{sea:o.sea,po:o.po,cup:o.cup,eu:o.eu,troph:o.troph,titles:o.titles,cups:o.cups,hist:o.hist,rival:o.rival,gone:o.gone,div:o.div})');
await page.evaluate(() => window.__legacy.ltab(null));
await clearOv(); await page.click('[data-tab="classement"]');
for (const d of [0, 2]) {
  await page.click(`main .chips button:nth-child(${d + 1})`);
  const ok = await page.evaluate(d => { const h = document.querySelector('main .chips + h2').textContent, tr = document.querySelectorAll('main .panel:nth-child(2) tbody tr');
    return window.__legacy.ltabV() === d && document.querySelectorAll('main .chips button')[d].className === 'on' && tr.length === 18 && h === document.querySelectorAll('main .chips button')[d].textContent; }, d);
  if (ok) seen.add('clic-compétitions-' + d); else problems.push(`Compétitions : division ${d} non affichée`);
  await check(`après le choix de la division ${d}`, 'classement');
}
// Clubs : sans rival, niveaux égaux (ordre gardé), niveaux et budgets arrondis ; puis une fiche de club ouverte depuis l'onglet
await clearOv();
await prep('window.__kl0={rival:G.rival,s:Object.fromEntries(Object.values(G.clubs).map(c=>[c.id,c.s]))}');
for (const [nom, code] of [['sans rival', 'G.rival=null'],
  ['niveaux égaux', 'G.L[0].filter(x=>x!=="ME").slice(0,6).forEach((id,i)=>{G.clubs[id].s=70.5});G.L[2].filter(x=>x!=="ME").slice(2,5).forEach(id=>{G.clubs[id].s=55.49;G.clubs[id].bud=1234567})']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`clubs forcés (${nom})`, 'clubs');
}
await prep('G.rival=window.__kl0.rival;for(const id in window.__kl0.s)if(G.clubs[id])G.clubs[id].s=window.__kl0.s[id]');
await clearOv(); await page.click('[data-tab="clubs"]');
// le 3e club de Ligue 1 (troisième rangée de cartes) : sa fiche s'ouvre
const kn = await page.evaluate(() => document.querySelectorAll('main .cards')[2].children[2].querySelector('b').textContent);
await page.evaluate(() => document.querySelectorAll('main .cards')[2].children[2].click());
if (await page.evaluate(n => document.querySelector('.ov .modal')?.getAttribute('aria-label') === n, kn)) seen.add('clic-clubs-fiche'); else problems.push('Clubs : la fiche du club ne s’ouvre pas');
await clearOv(); await check('après la fiche du club', 'clubs');
// Actualité : sans nouvelle, exactement 25 et plus de 25 nouvelles (les 25 premières), texte à échapper, budgets égaux,
// une division de moins de 6 autres clubs n'existe pas : notre division en Ligue 1 puis en Ligue 2
await clearOv();
await prep('window.__mo0={news:G.news,div:G.div}');
for (const [nom, code] of [['sans nouvelle', 'G.news=[]'], ['25 nouvelles', 'G.news=Array.from({length:25},(_,i)=>"Nouvelle "+i)'],
  ['30 nouvelles, texte à échapper', 'G.news=Array.from({length:30},(_,i)=>"Transfert <b>"+i+"</b> & co")'],
  ['budgets égaux', 'Object.values(G.clubs).filter(c=>c.div===G.div).slice(0,8).forEach(c=>{c.bud=4e6})'], ['Ligue 1', 'G.div=0'], ['Ligue 2', 'G.div=1'], ['Ligue 3', 'G.div=2']]) {
  await prep(code); seen.add('forcé-' + nom); await check(`actualité forcée (${nom})`, 'monde');
}
await prep('G.news=window.__mo0.news;G.div=window.__mo0.div');
// Personnages : relations aux seuils (24,9 / 25 / 69,9 / 70, extrêmes), arrondi, souvenirs (aucun, 1, plus de 4, positifs et
// négatifs, texte à échapper), sans rival désigné
await clearOv();
await prep('window.__np0=JSON.parse(JSON.stringify(G.npc));window.__np0r=G.rival');
const NPK = Object.keys(JSON.parse(readFileSync('data/club.json', 'utf8')).NPCD);
for (const [nom, rels] of [['seuils bas', [24.9, 25, 0, 100, 69.9, 70]], ['seuils hauts', [70, 69.9, 25, 24.9, 50.5, 49.5]]]) {
  await prep('const r=' + JSON.stringify(rels) + ';' + JSON.stringify(NPK) + '.forEach((k,i)=>{G.npc[k].rel=r[i]})'); seen.add('forcé-personnages-' + nom); await check(`personnages forcés (${nom})`, 'perso');
}
await prep(JSON.stringify(NPK) + '.forEach((k,i)=>{G.npc[k].mem=Array.from({length:i},(_,j)=>({y:2026+j,d:j%2?-3:2,txt:"Souvenir <i>"+j+"</i> & cie"}))});G.npc[NPK0].mem=[{y:2027,d:0,txt:"Neutre"}]'.replace('NPK0', JSON.stringify(NPK[0])));
seen.add('forcé-personnages-souvenirs'); await check('personnages forcés (souvenirs)', 'perso');
// portrait selon l'âge (l'ultra a 28 ans, les autres 52) : cheveux gris pour certains noms seulement, d'où plusieurs noms
for (let i = 0; i < 6; i++) { await prep(`G.npc.ultra.n="Kop "+${i};G.npc.maire.n="Maire "+${i}`); await check(`personnages forcés (noms ${i})`, 'perso'); }
await prep('G.rival=null'); seen.add('forcé-personnages-sans-rival'); await check('personnages forcés (sans rival)', 'perso');
await prep('G.npc=window.__np0;G.rival=window.__np0r');
// Histoire : club vierge (sans devise, trophée, record, légende, but ni match, ni saison), puis une longue histoire : records,
// légendes (hommage rendu ou non), anciens joueurs à égalité (clés numériques comprises : l'ordre des clés départage),
// plus de 10 buteurs ; puis l'hommage cliqué dans l'onglet Svelte
await clearOv();
await prep('window.__hi0=JSON.parse(JSON.stringify({motto:G.club.motto,troph:G.troph,rec:G.rec,legends:G.legends,alltime:G.alltime,hist:G.hist,sq:G.sq.map(p=>[p.tm,p.tg,p.y1])}))');
const HI = 'const L=(id,n,pos,tm,tg,hon)=>({id,n,pos,y1:2026,y2:2031,tm,tg,hon});';
for (const [nom, code] of [
  ['club vierge', 'G.club.motto="";G.troph=[];G.rec={};G.legends=[];G.alltime={};G.hist=[];G.wh=[];G.fin=[];G.sq.forEach(p=>{p.tm=0;p.tg=0})'],
  ['longue histoire', HI + 'G.club.motto="Toujours <debout>";G.troph=[{ic:"league",t:"Champion de France",y:"2030"}];G.rec={best:{txt:"1er en Ligue 2 (2029)"},win:{txt:"6-0 contre FC A"},att:{txt:"12 400 spectateurs"},tout:{txt:"Vente & co : 4 M€"}}'
    + ';G.legends=[L("l1","Jean Légende","A",140,62,1),L("l2","Paul Fidèle","D",210,3,0),L("l3","Marc Buteur","M",90,31,0)]'
    + ';G.alltime={"12":{n:"Ancien Douze",pos:"A",tm:50,tg:20,y1:2026,y2:2028},"7":{n:"Ancien Sept",pos:"M",tm:50,tg:20,y1:2026,y2:2029},b:{n:"Ancien B",pos:"D",tm:0,tg:0,y1:2027,y2:2027}}'
    + ';G.sq.forEach((p,i)=>{p.tg=i<12?20-i:0;p.tm=50-i;p.y1=i%2?2026:undefined});G.hist=[{y:2026,d:"Ligue 3",r:3,b:"Jean Légende"},{y:2027,d:"Ligue 2",r:1},{y:2028,d:"Ligue 1",r:12,b:"Marc Buteur"},{y:2029,d:"National 2",r:3,b:""}]'
    + ';const a=G.L[2].find(x=>x!=="ME"),b=G.L[1].find(x=>x!=="ME");G.clubs[a].n="Olympique <Titré>";const F=(y,d,att)=>({y,d,r:5,rev:4e6,exp:3.8e6,tin:0,tout:0,att,cash:1e6});G.fin=[F(2026,"Ligue 3",4200),F(2027,"Ligue 2",9100),F(2028,"Ligue 1",0)];G.wh=[{y:2026,ch:[{id:"ME",n:G.club.name},{id:b,n:"Ancien nom"},{id:a,n:"x"}],cdf:{id:"zz",n:"Club disparu"}},{y:2027,ch:[{id:b,n:"B"},{id:"ME",n:G.club.name},{id:a,n:"x"}]},{y:2028,ch:[{id:b,n:"B"},{id:a,n:"x"},{id:"ME",n:G.club.name}],cdf:{id:"ME",n:G.club.name}}]']]) {
  await prep(code); seen.add('forcé-histoire-' + nom); await check(`histoire forcée (${nom})`, 'histoire');
}
await clearOv(); await page.click('[data-tab="histoire"]');
// hommage à la 3e légende (Marc Buteur) : rendu, supporters en hausse, sauvegardé (supporters ramenés à 60 : déjà au maximum, ils
// ne pourraient pas monter)
const sup0 = await page.evaluate(() => { window.__G().supp = 60; window.__render(); return 60; });
const hb = await page.$$('main .cards .pc button'); if (hb[1]) await hb[1].click();
if (hb[1] && await page.evaluate(s0 => { const G = window.__G(), sv = JSON.parse(window.__kv('tribune-slot-' + (+window.__kv('tribune-cur') || 1)));
  return G.legends[2].hon && !G.legends[1].hon && G.supp > s0 && sv.legends?.[2]?.hon; }, sup0)) seen.add('clic-histoire-hommage'); else problems.push('Histoire : hommage à la mauvaise légende');
await check('après l’hommage', 'histoire');
await prep('const o=window.__hi0;Object.assign(G,{troph:o.troph,rec:o.rec,legends:o.legends,alltime:o.alltime,hist:o.hist});G.club.motto=o.motto;G.sq.forEach((p,i)=>{const s=o.sq[i];if(s){p.tm=s[0];p.tg=s[1];p.y1=s[2]}})');
// Cadre : situations forcées (devise, mercato ouvert, sauvegarde impossible, DNCG avec ou sans interdiction, jauge basse, les trois
// divisions), vues avec un onglet à colonne de droite (bureau) et un onglet pleine largeur (club) ; puis un clic dans le menu
await clearOv();
{
  const S0 = await page.evaluate(() => JSON.stringify(window.__G()));
  const sits = [['devise', G => { G.club.motto = 'Toujours <plus> & loin'; }], ['mercato', G => { const i = G.cal.findIndex((e, k) => k > G.ci && e.t === 'L'); G.ci = i; }],
    ['erreur', () => { window.__legacy.saveErr('Sauvegarde impossible : test <x> & co'); }], ['dncg', G => { G.dncg = { ban: 0, cap: 1234567 }; }],
    ['dncg-interdiction', G => { G.dncg = { ban: 1, cap: 2345678 }; G.supp = 12; }], ['division-1', G => { G.div = 1; G.coach.conf = 5; }], ['division-2', G => { G.div = 2; G.actio = 0; G.club.motto = ''; }]];
  for (const [k, fn] of sits) {
    await page.evaluate(([sav, src]) => { window.__set(() => JSON.parse(sav)); window.__legacy.saveErr(''); (0, eval)('(' + src + ')')(window.__G()); window.__render(); }, [S0, fn.toString()]);
    seen.add('forcé-cadre-' + k);
    for (const t of ['bureau', 'club']) await check('cadre forcé ' + k, t);
  }
  await page.evaluate(sav => { window.__set(() => JSON.parse(sav)); window.__legacy.saveErr(''); window.__legacy.tab('bureau'); window.__render(); }, S0);
  await page.click('nav.side [data-tab="finances"]');
  if (await page.evaluate(() => document.querySelector('nav.side button.on')?.dataset.tab === 'finances' && document.querySelector('main h2')?.textContent === (d => { d.innerHTML = window.__legacy.finances(); return d.querySelector('h2').textContent; })(document.createElement('div'))))
    seen.add('clic-menu'); else problems.push('Menu : le clic n’ouvre pas l’onglet');
  await check('après le clic dans le menu', 'finances');
}
// Fiche du joueur : situations forcées (un des nôtres avec tout : poste secondaire, formé au club, en vente, blessé, titularisation
// imposée, historique, plus de 8 blessures ; un prêté ; un joueur d'un autre club, mercato ouvert ou non ; un libre ; un joueur
// disparu), puis les boutons cliqués dans la fiche Svelte
await clearOv();
try {
  const S0 = await page.evaluate(() => JSON.stringify(window.__G()));
  const reset = () => page.evaluate(sav => { window.__set(() => JSON.parse(sav)); window.__legacy.sheet(null); window.__legacy.tab('bureau'); window.__render(); }, S0);
  const open = (code, sh) => page.evaluate(([code, sh]) => { const G = window.__G(); const x = new Function('G', code)(G); window.__legacy.sheet(sh || x); window.__render(); }, [code, sh]);
  const sits = [
    ['nôtre complet', `const p=G.sq[0];p.aca=1;p.r2=p.ro==='DC'?'DG':'DC';p.nat='Sénégal';p.from='FC <Autre>';p.tl=1;p.inj=3;p.ct=1;G.forced=p.id;
      p.sh=[{s:'2025-2026',d:'Ligue 3',mj:30,g:5,pd:3,m:6.8},{s:'2024-2025',d:'National 2',mj:4,g:0,pd:0,m:null}];
      p.ih=Array.from({length:10},(_,i)=>({d:'J'+(i+1),it:'Entorse <légère>',w:i+1,re:i%2}));p.ln=[6.5,7,5.25];p.h=[[1,60],[2,64],[3,90]];return {id:p.id,cid:null}`],
    ['nôtre sans rien', `const p=G.sq[G.sq.length-1];delete p.r2;p.aca=0;delete p.from;p.tl=0;p.inj=0;p.ct=4;G.forced=null;p.sh=[];p.ih=[];p.ln=[];p.h=[];return {id:p.id,cid:null}`],
    ['nôtre blessé, international', `const p=G.sq[1];p.inj=2;p.r=72;p.loan=0;G.forced=null;return {id:p.id,cid:null}`],
    // attributs aux limites (note + 5 : en vert ; note − 11 et − 12 : grisé ou non) ; 26 ans : plus de potentiel estimé
    ['nôtre aux limites', `const p=G.sq[4];p.r=60;p.age=26;p.o=[-11,-12,5,4,0,0,0,0,0,0].slice(0,p.o?p.o.length:6);return {id:p.id,cid:null}`],
    ['nôtre prêté', `const p=G.sq[2];p.loan=1;return {id:p.id,cid:null}`],
    ['nôtre avec clauses', `const p=G.sq[3];p.k={pm:4500,cd:1,pu:60000,cl:2500000,rv:{c:'FC <Ancien>',pct:.2,px:800000}};return {id:p.id,cid:null}`],
    ['autre club, mercato fermé', `const i=G.cal.findIndex((e,k)=>k>G.ci&&e.t==='L'&&new Date(e.d).getMonth()===10);if(i>0)G.ci=i;const c=G.L[G.div].find(x=>x!=='ME');return {id:G.clubs[c].sq[0].id,cid:c}`],
    ['autre club, mercato ouvert', `const i=G.cal.findIndex(e=>e.t==='L'&&new Date(e.d).getMonth()===0);if(i>=0)G.ci=i;const c=G.L[(G.div+1)%3].find(x=>x!=='ME');return {id:G.clubs[c].sq[3].id,cid:c}`],
    ['libre', `const i=G.cal.findIndex(e=>e.t==='L'&&new Date(e.d).getMonth()===0);if(i>=0)G.ci=i;return {id:G.free[0].id,cid:'FREE'}`],
    ['disparu', `return {id:'zzz-absent',cid:null}`]];
  for (const [k, code] of sits) { await reset(); await open(code); seen.add('forcé-fiche-' + k); for (const t of ['bureau', 'club']) await check('fiche forcée ' + k, t); }
  // un joueur disparu ferme sa fiche : la fiche de club en attente derrière elle s'affiche
  await reset();
  await page.evaluate(() => { const G = window.__G(); window.__legacy.clubSheet(G.L[G.div].find(x => x !== 'ME')); window.__legacy.sheet({ id: 'zzz-absent', cid: null }); window.__render(); });
  if (await page.evaluate(() => !!document.querySelector('#clubclose') && !document.querySelector('.modal.sheet'))) seen.add('fiche:disparu-fiche-club'); else problems.push('Fiche : un joueur disparu cache la fiche du club');
  await clearOv(); await reset();
  // intérêt des joueurs d'autres clubs : bas (rouge), moyen (orange), haut (vert), raisons neutres (•) ; comparé une fois par cas
  const ids = await page.evaluate(() => { const G = window.__G(); return [0, 1, 2].flatMap(d => G.L[d].filter(c => c !== 'ME').slice(0, 6).flatMap(c => G.clubs[c].sq.slice(0, 5).map(p => ({ id: p.id, cid: c })))); });
  const got = new Set();
  for (const sh of ids) {
    await page.evaluate(sh => { window.__legacy.sheet(sh); window.__render(); }, sh);
    const k = await page.evaluate(() => { const i = document.querySelector('.modal.sheet .intr .bar i'); if (!i) return []; const w = parseFloat(i.style.width);
      return [w >= 55 ? 'intérêt-haut' : w >= 40 ? 'intérêt-moyen' : 'intérêt-bas', w >= 50 && w < 55 && 'intérêt-50-54', [...document.querySelectorAll('.modal.sheet .why li')].some(l => l.textContent.startsWith('•')) && 'intérêt-neutre'].filter(Boolean); });
    const nw = k.filter(x => !got.has(x));
    if (nw.length) { nw.forEach(x => { got.add(x); seen.add('fiche:' + x); }); await check('fiche, ' + nw.join(', '), 'mercato'); }
  }
  await reset();
  // boutons : imposer, laisser le coach décider, liste des transferts (placer, retirer), prolonger (négociation), fermer, clic à côté
  const st = () => page.evaluate(() => { const G = window.__G(), sh = document.querySelector('.modal.sheet'); return { open: !!sh, forced: G.forced, neg: !!document.querySelector('#nclose') }; });
  const P = await page.evaluate(() => { const G = window.__G(); const p = G.sq.find(x => !x.inj && !x.loan && x.ct <= 2) || G.sq.find(x => !x.inj && !x.loan); p.ct = 1; p.tl = 0; G.forced = null; window.__render(); return p.id; });
  await open('return null', { id: P, cid: null });
  await page.click('.modal.sheet [data-force]:not([data-force="0"])');
  if ((await st()).forced === P && (await st()).open && JSON.parse(await page.evaluate(() => window.__kv('tribune-slot-' + window.__legacy.slot()))).forced === P) seen.add('clic-fiche-imposer'); else problems.push('Fiche : imposer sans effet');
  await check('fiche après imposer', 'club');
  await page.click('.modal.sheet [data-force="0"]');
  if ((await st()).forced == null) seen.add('clic-fiche-laisser'); else problems.push('Fiche : laisser le coach décider sans effet');
  await page.click('.modal.sheet [data-tl]');
  const tl1 = await page.evaluate(id => window.__G().sq.find(p => p.id === id).tl && JSON.parse(window.__kv('tribune-slot-' + window.__legacy.slot())).sq.find(p => p.id === id).tl, P);
  await check('fiche après liste des transferts', 'club');
  await page.click('.modal.sheet [data-tl]');
  if (tl1 && !(await page.evaluate(id => window.__G().sq.find(p => p.id === id).tl, P))) seen.add('clic-fiche-liste'); else problems.push('Fiche : liste des transferts sans effet');
  await page.click('.modal.sheet [data-renew]');
  if (!(await st()).open && (await st()).neg) seen.add('clic-fiche-prolonger'); else problems.push('Fiche : prolonger n’ouvre pas la négociation');
  await clearOv();
  await open('return null', { id: P, cid: null }); await page.click('#closeSheet');
  if (!(await st()).open) seen.add('clic-fiche-fermer'); else problems.push('Fiche : Fermer sans effet');
  await open('return null', { id: P, cid: null }); await page.mouse.click(4, 4);
  if (!(await st()).open) seen.add('clic-fiche-à-côté'); else problems.push('Fiche : clic à côté sans effet');
  // négocier (joueur d'un autre club, mercato ouvert)
  await reset();
  const O = await page.evaluate(() => { const G = window.__G(), i = G.cal.findIndex(e => e.t === 'L' && new Date(e.d).getMonth() === 0); if (i >= 0) G.ci = i; const c = G.L[G.div].find(x => x !== 'ME'); return { id: G.clubs[c].sq[1].id, cid: c }; });
  await open('return null', O); await page.click('.modal.sheet [data-neg]');
  if (!(await st()).open && (await st()).neg) seen.add('clic-fiche-négocier'); else problems.push('Fiche : Négocier n’ouvre pas la négociation');
  await clearOv(); await reset();
} catch (e) { problems.push('Fiche : ' + String(e.message || e).split('\n')[0]); }
// Négociation : situations forcées (indemnité au premier essai ou au deuxième avec paiement échelonné et joueur clé, salaire d'un
// joueur libre, prolongation, finie avec ou sans joueur, joueur disparu en cours : la fiche derrière s'affiche), puis les boutons
await clearOv();
try {
  const S0 = await page.evaluate(() => JSON.stringify(window.__G()));
  const reset = () => page.evaluate(sav => { window.__set(() => JSON.parse(sav)); window.__legacy.sheet(null); window.__legacy.negV(null); window.__legacy.tab('bureau'); window.__render(); }, S0);
  // ouvre une négociation (T.startNeg, comme le jeu) avec le premier joueur intéressé de la liste, puis la modifie
  const open = (pick, tw) => page.evaluate(([pick, tw]) => { const G = window.__G(); const cands = new Function('G', pick)(G);
    for (const [cid, id] of cands) { const n = T.startNeg(G, cid, id, 0); if (n) { Object.assign(n, new Function('G', 'n', tw)(G, n) || {}); window.__legacy.negV(n); window.__render(); return true; } } return false; }, [pick, tw]);
  const others = "return G.L[G.div].filter(c=>c!=='ME').flatMap(c=>G.clubs[c].sq.slice(0,6).map(p=>[c,p.id]))";
  const sits = [
    ['club, premier essai', others, "const p=window.__G().clubs[n.cid].sq.find(x=>x.id===n.id);p.r2=p.ro==='DC'?'DG':'DC';return {rival:'AS <Rivale>',msg:''}"],
    ['club, deuxième essai, échelonné, joueur clé', others, "return {tries:1,inst:true,nfs:true,floor:n.ask*1.3,msg:'Le club refuse <net> & sec.'}"],
    ['club, troisième essai, joueur ordinaire', others, "return {tries:2,nfs:false}"],
    ['joueur libre', "return G.free.slice(0,20).map(p=>['FREE',p.id])", "return {stage:'player',dem:n.dem||250000,yrs:3}"],
    ['étranger', "return (G.abroad||[]).slice(0,20).map(p=>['ABR',p.id])", "return {}"],
    ['prolongation', "return G.sq.map(p=>['ME',p.id])", "return {yrs:1}"],
    ['club avec intéressement', others, "return {rv:.2}"],
    ['club, joueur clé, intéressement', others, "return {tries:1,nfs:true,floor:n.ask*1.3,rv:.1}"],
    ['joueur, toutes les clauses', "return G.free.slice(0,20).map(p=>['FREE',p.id])", "return {stage:'player',dem:n.dem||250000,yrs:3,pv:.2,cd:true,pu:true,lib:true}"],
    ['prolongation, part variable', "return G.sq.map(p=>['ME',p.id])", "return {pv:.1,cd:true}"],
    ['joueur, clauses en Ligue 1', "G.div=2;return G.free.slice(0,20).map(p=>['FREE',p.id])", "return {stage:'player',dem:n.dem||250000,pu:true,lib:true}"],
    ['finie', others, "return {stage:'done',msg:'Accord trouvé.'}"],
    ['finie sans joueur', others, "return {stage:'done',id:'zzz-absent',msg:'Le joueur est parti.'}"]];
  for (const [k, pick, tw] of sits) { await reset(); if (!(await open(pick, tw))) continue; seen.add('forcé-négo-' + k); for (const t of ['bureau', 'mercato']) await check('négociation forcée ' + k, t); }
  // un joueur disparu en cours de négociation : elle se ferme, la fiche ouverte derrière elle s'affiche
  await reset();
  await page.evaluate(() => { const G = window.__G(); window.__legacy.sheet({ id: G.sq[0].id, cid: null }); window.__legacy.negV({ cid: 'ME', id: 'zzz-absent', stage: 'club', I: null, msg: '' }); window.__render(); });
  if (await page.evaluate(() => !window.__legacy.negG() && !!document.querySelector('.modal.sheet') && !document.querySelector('#nclose'))) seen.add('négo:disparu'); else problems.push('Négociation : un joueur disparu ne la ferme pas');
  await reset();
  // boutons : paiement échelonné (sans redessiner), une offre au club (sauvegardée), durée et offre au joueur, abandonner,
  // fermer d'un clic à côté une fois finie (la fiche aussi)
  const N = () => page.evaluate(() => { const n = window.__legacy.negG(); return n && { stage: n.stage, inst: n.inst, tries: n.tries, yrs: n.yrs, msg: n.msg }; });
  /** Clique une offre : le résultat (partie et négociation) doit être celui du jeu appelé avec le coefficient attendu, et sauvegardé */
  const offer = async (sel, fn, k) => {
    const want = await page.evaluate(([fn, k]) => { const G = window.__G(), n = window.__legacy.negG(); const g = JSON.parse(JSON.stringify(G)), m = JSON.parse(JSON.stringify(n));
      T.setRandom(T.srng(77)); T[fn](g, m, k); delete g.saved; return JSON.stringify([g, m]); }, [fn, k]);
    const sv0 = await page.evaluate(() => JSON.parse(window.__kv('tribune-slot-' + window.__legacy.slot())).saved);
    await page.evaluate(() => T.setRandom(T.srng(77))); await page.click(sel);
    const got = await page.evaluate(() => { const g = JSON.parse(JSON.stringify(window.__G())); delete g.saved; return JSON.stringify([g, window.__legacy.negG()]); });
    const sv = await page.evaluate(() => JSON.parse(window.__kv('tribune-slot-' + window.__legacy.slot())).saved);
    return got === want && sv !== sv0;
  };
  if (!(await open(others, "return {}"))) throw new Error('aucun joueur ne veut négocier');
  // (une négociation commence paiement échelonné coché : un clic le retire, un second le remet)
  const i0 = (await N()).inst;
  await page.click('#ninst');
  if ((await N()).inst === !i0 && await page.evaluate(i0 => document.querySelector('#ninst').checked === !i0, i0)) seen.add('clic-négo-échelonné'); else problems.push('Négociation : paiement échelonné sans effet');
  await page.click('#ninst');
  if ((await N()).inst === i0) seen.add('clic-négo-échelonné-retiré'); else problems.push('Négociation : paiement échelonné non retiré');
  // intéressement à la revente : 20 % (prix affiché −12 %), puis l'offre au club se fait avec
  await page.click('[data-nrv="0.2"]');
  if (await page.evaluate(() => window.__legacy.negG().rv === .2 && document.querySelector('[data-nrv="0.2"]').className === 'on')) seen.add('clic-négo-intéressement'); else problems.push('Négociation : intéressement sans effet');
  await check('après l’intéressement', 'mercato');
  if (await offer('[data-nc="1.2"]', 'negClub', 1.2)) seen.add('clic-négo-offre-club'); else problems.push('Négociation : l’offre au club n’est pas celle du jeu (+20 %) ou n’est pas sauvegardée');
  await check('après une offre au club', 'mercato');
  await reset();
  if (!(await open(others, "return {stage:'player',dem:n.dem||300000,yrs:2}"))) throw new Error('aucun joueur ne veut négocier');
  await page.click('[data-ny="4"]');
  if ((await N()).yrs === 4 && await page.evaluate(() => document.querySelector('[data-ny="4"]').className === 'on')) seen.add('clic-négo-durée'); else problems.push('Négociation : durée sans effet');
  await check('après la durée', 'mercato');
  // clauses : part variable 20 %, clause de descente, clause libératoire (cochées puis la libératoire décochée et recochée)
  await page.click('[data-npv="0.2"]'); await page.click('#ncd'); await page.click('#nlib'); await page.click('#nlib'); await page.click('#nlib');
  if (await page.evaluate(() => { const n = window.__legacy.negG(); return n.pv === .2 && n.cd === true && n.lib === true && document.querySelector('#ncd').checked && /Au contrat : prime de/.test(document.querySelector('.ov').textContent); })) seen.add('clic-négo-clauses'); else problems.push('Négociation : clauses sans effet');
  await check('après les clauses', 'mercato');
  if (await offer('[data-np="1.15"]', 'negPlayer', 1.15)) seen.add('clic-négo-offre-joueur'); else problems.push('Négociation : l’offre au joueur n’est pas celle du jeu (+15 %) ou n’est pas sauvegardée');
  await check('après une offre au joueur', 'mercato');
  await reset();
  // offre hors norme (joueur clé) : coefficient arrondi comme l'ancien bouton (3 décimales). Cas limite : 100 M€ demandés, l'arrondi
  // (1,850 au lieu de 1,85049) fait tomber l'offre sous le minimum exigé (défaut de l'original, gardé) : le club refuse
  if (!(await open(others, "window.__G().dncg=null;return {nfs:true,ask:1e8,floor:1e8*1.85049/1.5}"))) throw new Error('aucun joueur ne veut négocier');
  const kH = await page.evaluate(() => { const n = window.__legacy.negG(); return +(n.floor * 1.5 / n.ask).toFixed(3); });
  if (await offer('.opt button:nth-child(4)', 'negClub', kH)) seen.add('clic-négo-hors-norme'); else problems.push('Négociation : l’offre hors norme n’est pas celle du jeu (coefficient arrondi)');
  await reset();
  await open(others, "return {}"); await page.click('#nclose');
  if (!(await N()) && !(await page.$('#nclose'))) seen.add('clic-négo-abandonner'); else problems.push('Négociation : Abandonner sans effet');
  await open(others, "return {stage:'done',msg:'Fini.'}"); await page.mouse.click(4, 4);
  if (!(await N())) seen.add('clic-négo-à-côté'); else problems.push('Négociation : clic à côté sans effet une fois finie');
  await open(others, "return {}"); await page.mouse.click(4, 4);
  if (await N()) seen.add('clic-négo-à-côté-en-cours'); else problems.push('Négociation : un clic à côté ferme une négociation en cours');
  await clearOv(); await reset();
} catch (e) { problems.push('Négociation : ' + String(e.message || e).split('\n')[0]); }
// Fiche club : un club de chaque division, le rival, un club à qui nous prêtons un joueur, un club disparu (la fiche se ferme) ;
// puis un nom cliqué (fiche du joueur, fiche club fermée) et Fermer
await clearOv();
try {
  const S0 = await page.evaluate(() => JSON.stringify(window.__G()));
  const reset = () => page.evaluate(sav => { window.__set(() => JSON.parse(sav)); window.__legacy.sheet(null); window.__legacy.negV(null); window.__legacy.clubSheet(null); window.__legacy.tab('bureau'); window.__render(); }, S0);
  const open = code => page.evaluate(code => { const G = window.__G(); window.__legacy.clubSheet(new Function('G', code)(G)); window.__render(); }, code);
  const sits = [['Ligue 3', "return G.L[0].find(c=>c!=='ME'&&c!==G.rival)"], ['Ligue 2', "return G.L[1].find(c=>c!=='ME')"], ['Ligue 1', "return G.L[2].find(c=>c!=='ME')"],
    ['rival', "if(!G.rival||!G.clubs[G.rival])G.rival=G.L[G.div].find(c=>c!=='ME');return G.rival"], ['titré', "const c=G.L[2].find(x=>x!=='ME');const n=G.clubs[c].n,X={id:c,n};G.wh=[2027,2028,2029,2030,2031,2032].map((y,i)=>({y,ch:[{id:'q',n:'Q'},i%2?X:{id:'r',n:'R'},X],cdf:i<2?X:{id:'ME',n:G.club.name}}));return c"],
    ['prêt', "const c=G.L[G.div].find(x=>x!=='ME'&&x!==G.rival);G.clubs[c].sq[2].lo='ME';G.clubs[c].sq[4].lo=G.rival;return c"], ['disparu', "return 'zzz-club-absent'"]];
  let gone = false;   // club disparu : fiche fermée par l'affichage du jeu, avant toute comparaison (l'ancien clubHTML la fermerait aussi)
  for (const [k, code] of sits) { await reset(); await open(code); if (k === 'disparu') gone = await page.evaluate(() => !document.querySelector('#clubclose') && window.__legacy.clubSheetV() === null);
    seen.add('forcé-fiche-club-' + k); for (const t of ['bureau', 'clubs']) await check('fiche club forcée ' + k, t); }
  if (gone) seen.add('fiche-club:disparu'); else problems.push('Fiche club : un club disparu reste affiché');
  await reset();
  const C = await page.evaluate(() => { const G = window.__G(); return G.L[G.div].find(x => x !== 'ME'); });
  await open(`return ${JSON.stringify(C)}`);
  const pid = await page.evaluate(() => { const b = document.querySelectorAll('#clubclose')[0].closest('.ov').querySelectorAll('button.lnk')[3]; b.click(); return b.dataset.sheet; });
  if (await page.evaluate(([pid, C]) => !document.querySelector('#clubclose') && !!document.querySelector('.modal.sheet') && document.querySelector('.modal.sheet h2').textContent === window.__G().clubs[C].sq.find(p => p.id === pid).n, [pid, C])) seen.add('clic-fiche-club-joueur');
  else problems.push('Fiche club : le nom n’ouvre pas la fiche du joueur');
  await check('après un nom de la fiche club', 'clubs');
  await reset(); await open(`return ${JSON.stringify(C)}`); await page.click('#clubclose');
  if (await page.evaluate(() => !document.querySelector('#clubclose'))) seen.add('clic-fiche-club-fermer'); else problems.push('Fiche club : Fermer sans effet');
  await reset();
} catch (e) { problems.push('Fiche club : ' + String(e.message || e).split('\n')[0]); }
// Comparaison : deux des nôtres au même poste (égalités forcées), un des nôtres et un joueur d'un autre club à un autre poste (poste
// secondaire, contrat d'un an), un joueur disparu (la fenêtre se ferme) ; puis Fermer
await clearOv();
try {
  const S0 = await page.evaluate(() => JSON.stringify(window.__G()));
  const reset = () => page.evaluate(sav => { window.__set(() => JSON.parse(sav)); window.__legacy.sheet(null); window.__legacy.negV(null); window.__legacy.clubSheet(null); window.__legacy.cmpOpenS(false); window.__legacy.tab('bureau'); window.__render(); }, S0);
  const open = code => page.evaluate(code => { const G = window.__G(); window.__legacy.cmp(new Function('G', code)(G)); window.__legacy.cmpOpenS(true); window.__render(); }, code);
  const sits = [
    ['même poste, égalités', "const [a,b]=G.sq.filter(p=>p.pos==='M');b.r=a.r;b.pe=a.pe;b.o=[...(a.o||[])];b.age=a.age;return [{cid:'ME',id:a.id},{cid:'ME',id:b.id}]"],
    ['postes différents', "const a=G.sq.find(p=>p.pos==='G'),c=G.L[G.div].find(x=>x!=='ME'),b=G.clubs[c].sq.find(p=>p.pos==='A');a.r2=a.ro==='GB'?'DC':'GB';a.ct=1;return [{cid:'ME',id:a.id},{cid:c,id:b.id}]"],
    ['joueur disparu', "return [{cid:'ME',id:G.sq[0].id},{cid:'ME',id:'zzz-absent'}]"]];
  let gone = false;
  for (const [k, code] of sits) { await reset(); await open(code); if (k === 'joueur disparu') gone = await page.evaluate(() => !document.querySelector('#cmpclose') && window.__legacy.cmpOpenV() === false);
    seen.add('forcé-comparaison-' + k); for (const t of ['bureau', 'recherche']) await check('comparaison forcée ' + k, t); }
  if (gone) seen.add('comparaison:disparu'); else problems.push('Comparaison : un joueur disparu ne la ferme pas');
  await reset(); await open("return [{cid:'ME',id:G.sq[0].id},{cid:'ME',id:G.sq[1].id}]"); await page.click('#cmpclose');
  if (await page.evaluate(() => !document.querySelector('#cmpclose') && window.__legacy.cmpOpenV() === false)) seen.add('clic-comparaison-fermer'); else problems.push('Comparaison : Fermer sans effet');
  await reset();
} catch (e) { problems.push('Comparaison : ' + String(e.message || e).split('\n')[0]); }
// Fenêtre du jeu : tutoriel (prioritaire), célébrations (chaque trophée, texte à échapper), objectif (L3, L1 avec Europe),
// abonnements, bilan avec ou sans appel DNCG, National 2, fin de mandat (sans lignes, pluriels) ; puis chaque bouton cliqué, dont
// le résultat doit être celui de l'action du jeu (même graine), sauvegardé, et « Nouvelle partie » qui efface l'emplacement
await clearOv();
try {
  const S0 = await page.evaluate(() => JSON.stringify(window.__G()));
  const reset = () => page.evaluate(sav => { window.__set(() => JSON.parse(sav)); window.__legacy.sheet(null); window.__legacy.negV(null); window.__legacy.clubSheet(null); window.__legacy.cmpOpenS(false); window.__legacy.tab('bureau'); window.__render(); }, S0);
  const set = code => page.evaluate(code => { new Function('G', code)(window.__G()); window.__render(); }, code);
  const C = (t, ic) => `{t:${JSON.stringify(t)},ic:'${ic}',txt:'Le <b>kop</b> & la ville',y:'2027-2028'}`;
  const sits = [
    ['tuto', "G.tuto=1;G.modal={k:'obj'};G.celeb=[" + C('Montée', 'up') + "]"],
    ['célébration coupe', "G.celeb=[" + C('Vainqueur de la Coupe de France', 'cup') + "," + C('Champion', 'league') + "]"],
    ['célébration Europe', "G.celeb=[" + C('Vainqueur de la Ligue des champions', 'eu') + "]"], ['célébration montée', "G.celeb=[" + C('Montée en Ligue 2', 'up') + "];G.club.c1='#123456'"],
    ['objectif', "G.modal={k:'obj'};G.aboStep=0;G.eu=null"], ['objectif L1 Europe', "G.div=2;G.modal={k:'obj'};G.aboStep=0;G.eu={comp:'LDC'}"], ['objectif L2 Europe', "G.div=1;G.modal={k:'obj'};G.aboStep=0;G.eu={comp:'LC'}"],
    ['abonnements', "G.modal={k:'obj'};G.aboStep=1;G.supp=77"],
    ['bilan', "G.modal={k:'season',lines:['Tu finis <b>3e</b>.','Ligne & deux']};G.dncg=null"], ['bilan appel', "G.modal={k:'season',lines:['DNCG']};G.dncg={ban:1,cap:1e6};G.dncgApp=0"],
    ['bilan appel L1', "G.div=2;G.modal={k:'season',lines:[]};G.dncg={ban:1,cap:1e6};G.dncgApp=0"],
    ['bilan appel fait', "G.modal={k:'season',lines:[]};G.dncg={ban:1,cap:1e6};G.dncgApp=1"],
    ['National 2', "G.modal={k:'n2',lines:['Relégué <i>en N2</i>.']}"],
    ['fin sans lignes', "G.modal={k:'over'};G.over='Révoqué <par> les actionnaires & co';G.hist=[{}];G.titles=0;G.cups=0"],
    ['fin pluriels', "G.modal={k:'over',lines:['Une ligne']};G.over='Fin';G.hist=[{},{},{}];G.titles=2;G.cups=3"], ['fin singuliers', "G.modal={k:'over',lines:[]};G.over='Fin';G.hist=[{},{}];G.titles=1;G.cups=1"],
    ['rien', "G.modal=null;G.celeb=[];G.tuto=0"]];
  for (const [k, code] of sits) { await reset(); await set(code); seen.add('forcé-fenêtre-' + k); for (const t of ['bureau', 'finances']) await check('fenêtre forcée ' + k, t); }
  /** Clique un bouton de la fenêtre : la partie doit être celle de l'action du jeu (même graine, bornes, sauvegarde), et sauvegardée */
  const click = async (code, sel, fn, ...a) => {
    await reset(); await set(code);
    const want = await page.evaluate(([fn, a]) => { const sav = JSON.stringify(window.__G()); T.setRandom(T.srng(77)); window.__legacy.doA(fn, ...a);
      const g = JSON.parse(JSON.stringify(window.__G())); delete g.saved; window.__set(() => JSON.parse(sav)); window.__render(); return JSON.stringify(g); }, [fn, a]);
    const sv0 = await page.evaluate(() => JSON.parse(window.__kv('tribune-slot-' + window.__legacy.slot())).saved);
    await page.evaluate(() => T.setRandom(T.srng(77))); await page.click(sel);
    const got = await page.evaluate(() => { const g = JSON.parse(JSON.stringify(window.__G())); delete g.saved; return JSON.stringify(g); });
    const sv = await page.evaluate(() => JSON.parse(window.__kv('tribune-slot-' + window.__legacy.slot())).saved);
    if (got === want && sv !== sv0) seen.add('clic-fenêtre-' + fn + a.join('')); else problems.push(`Fenêtre : le bouton ${sel} ne fait pas ${fn}(${a})`);
  };
  await click("G.tuto=1", '#tutook', 'finirTuto');
  await click("G.celeb=[" + C('Montée', 'up') + "," + C('Champion', 'league') + "]", '#celebok', 'fermerCelebration');
  for (const i of [0, 1, 2]) await click("G.modal={k:'obj'};G.aboStep=0", `[data-obj="${i}"]`, 'annoncerObjectif', i);
  for (const i of [0, 1, 2]) await click("G.modal={k:'obj'};G.aboStep=1", `[data-abo="${i}"]`, 'lancerAbonnements', i);
  await click("G.modal={k:'season',lines:[]};G.dncg={ban:1,cap:1e6};G.dncgApp=0;G.actio=60;G.cash=5e5", '#appeal', 'faireAppel');
  // (en National 2, notre club ne joue plus en Ligue 3 : un club monté du National 2 prend sa place, comme après une vraie relégation ;
  // si la saison jouée nous a fait monter, notre club est d'abord ramené en Ligue 3, échangé avec un club de Ligue 3)
  await click("const d0=G.L.findIndex(l=>l.includes('ME'));if(d0>0){const x=G.L[0].find(y=>y!=='ME');G.L[d0][G.L[d0].indexOf('ME')]=x;G.clubs[x].div=d0;G.L[0][G.L[0].indexOf(x)]='ME';G.div=0}"
    + "G.modal={k:'n2',lines:[]};G.n2=1;const c=JSON.parse(JSON.stringify(G.clubs[G.L[0].find(x=>x!=='ME')]));c.id='n2x';c.n='Promu de N2';c.sq.forEach((p,i)=>{p.id='n2x'+i});G.clubs.n2x=c;G.L[0][G.L[0].indexOf('ME')]='n2x'", '#n2go', 'saisonNationale2');
  // « Passer à l'intersaison » : le vrai bilan d'une saison finie
  const fin = await page.evaluate(() => { const G = window.__G(); return G.cal.findIndex(e => e.t === 'END'); });
  await click(`G.ci=${fin};G.modal={k:'season',lines:[]}`, '#ok', 'nouvelleSaison');
  // « Démissionner » (National 2) et « Nouvelle partie » (fin de mandat) : emplacement effacé, écran de création
  for (const [k, code] of [['national-2', "G.modal={k:'n2',lines:[]}"], ['fin', "G.modal={k:'over'};G.over='Fin';G.hist=[]"]]) {
    await reset(); await set(code); const key = await page.evaluate(() => 'tribune-slot-' + window.__legacy.slot()), kv0 = await page.evaluate(k => window.__kv(k), key);
    await page.click('#restart');
    if (await page.evaluate(k => window.__G() === null && window.__kv(k) == null && !!document.querySelector('.creation, #app') && !document.querySelector('header.top'), key)) seen.add('clic-fenêtre-recommencer-' + k);
    else problems.push('Fenêtre : « ' + k + ' » ne recommence pas la partie');
    await page.evaluate(([k, v]) => window.__legacy.kv(k, v), [key, kv0]);
  }
  await reset();
} catch (e) { problems.push('Fenêtre : ' + String(e.message || e).split('\n')[0]); }
// Consignes à l'entraîneur (étape 5) : gros match (derby, consigne déjà donnée, consigne contraire au style du coach, consigne
// d'une autre étape, Coupe de France en quarts, match ordinaire), au Bureau ; puis chaque bouton cliqué, dont le résultat doit
// être celui de l'action du jeu (donnerConsigne), et sauvegardé
await clearOv();
try {
  const S0 = await page.evaluate(() => JSON.stringify(window.__G()));
  const reset = () => page.evaluate(sav => { window.__set(() => JSON.parse(sav)); window.__legacy.sheet(null); window.__legacy.negV(null); window.__legacy.clubSheet(null); window.__legacy.cmpOpenS(false); window.__legacy.tab('bureau'); window.__render(); }, S0);
  const set = code => page.evaluate(code => { new Function('G', code)(window.__G()); window.__render(); }, code);
  const L = "G.pending=[];G.modal=null;G.over=null;const i=G.cal.findIndex((e,j)=>j>=G.ci&&e.t==='L');G.ci=i>=0?i:G.cal.findIndex(e=>e.t==='L');";
  const derby = L + "G.rival=T.nextOpp(G).id;";
  const sits = [
    ['derby', derby], ['derby consigne', derby + "G.coach.sty='pos';G.coach.ps='pos';G.cons={ci:G.ci,k:'rot'}"],
    ['derby consigne contraire', derby + "G.coach.n='Jean <Le> Coach & co';G.coach.sty='pres';G.coach.ps='pres';G.cons={ci:G.ci,k:'prud'}"],
    ['derby consigne périmée', derby + "G.cons={ci:G.ci+1,k:'pres'}"],
    ['coupe quarts', "G.pending=[];G.modal=null;G.over=null;G.ci=G.cal.findIndex(e=>e.t==='C'&&e.k===7);G.cup=Object.assign(G.cup||{hist:[]},{alive:true})"],
    ['match ordinaire', L + "G.rival=null;G.week=0"]];
  for (const [k, code] of sits) { await reset(); await set(code); seen.add('forcé-consigne-' + k); await check('consigne forcée ' + k, 'bureau'); }
  if (!(await page.evaluate(() => { const b = document.querySelector('[data-cons="prud"]'); return !b; }))) problems.push('Consigne : des boutons sur un match ordinaire');
  for (const k of ['prud', 'pres', 'rot', '']) {
    await reset(); await set(derby + (k ? '' : "G.cons={ci:G.ci,k:'pres'}"));
    const want = await page.evaluate(k => { const sav = JSON.stringify(window.__G()); window.__legacy.doA('donnerConsigne', k || null);
      const g = JSON.parse(JSON.stringify(window.__G())); delete g.saved; window.__set(() => JSON.parse(sav)); window.__render(); return JSON.stringify(g); }, k);
    const sv0 = await page.evaluate(() => JSON.parse(window.__kv('tribune-slot-' + window.__legacy.slot())).saved);
    await page.click(`[data-cons="${k}"]`);
    const got = await page.evaluate(() => { const g = JSON.parse(JSON.stringify(window.__G())); delete g.saved; return JSON.stringify(g); });
    const sv = await page.evaluate(() => JSON.parse(window.__kv('tribune-slot-' + window.__legacy.slot())).saved);
    const on = await page.evaluate(k => document.querySelector(`[data-cons="${k}"]`)?.className, k);
    if (got === want && sv !== sv0 && on === 'on' && JSON.parse(got).cons?.k == (k || undefined)) seen.add('clic-consigne-' + (k || 'aucune'));
    else problems.push(`Consigne : le bouton « ${k || 'aucune'} » ne fait pas donnerConsigne(${k || 'null'}) ou n'est pas affiché comme choisi`);
    await check('consigne cliquée ' + (k || 'aucune'), 'bureau');
  }
  await reset();
} catch (e) { problems.push('Consigne : ' + String(e.message || e).split('\n')[0]); }
const LIVE_SAV = await page.evaluate(() => JSON.stringify(window.__G()));
// Sauvegardes : emplacements vides ou pleins (partie sans date d'enregistrement), suppression à confirmer, code exporté ; puis
// les gestes dans l'onglet Svelte : copier la partie ailleurs, supprimer (deux clics), charger, exporter (code, copie, fichier),
// importer (code invalide, code valide, fichier invalide) et, en dernier, l'écran de création
await clearOv();
const SAV = await page.evaluate(() => { const G = window.__G(); return JSON.stringify(G); });
const slotOf = () => page.evaluate(() => window.__legacy.slot());
const kvSlot = n => page.evaluate(n => window.__kv('tribune-slot-' + n), n);
await page.evaluate(() => { window.__legacy.kv('tribune-slot-2', null); window.__legacy.kv('tribune-slot-3', null); window.__render(); });
seen.add('forcé-sauvegardes-vides'); await check('sauvegardes (autres emplacements vides)', 'saves');
await page.evaluate(sav => { const g = JSON.parse(sav); g.club.name = 'Autre <Club> & co'; g.div = 0; g.year = 2031; delete g.saved; window.__legacy.kv('tribune-slot-3', JSON.stringify(g)); window.__legacy.delAsk(3); window.__legacy.expTxt('{"code":"<test> & co"}'); window.__render(); }, SAV);
seen.add('forcé-sauvegardes-pleines'); await check('sauvegardes (emplacement 3 plein, suppression à confirmer, code exporté)', 'saves');
await page.evaluate(() => { window.__legacy.delAsk(0); window.__legacy.expTxt(''); window.__render(); });
// (une erreur en cours de route, par exemple une partie mal chargée, est un échec du test, pas un plantage)
try {
  await clearOv(); await page.click('[data-tab="saves"]');
  const slot0 = await slotOf();
  const clickText = async (n, txt) => { const ok = await page.evaluate(([n, txt]) => { const b = [...[...document.querySelectorAll('main .panel:first-child .row')][n - 1].querySelectorAll('button')].find(x => x.textContent === txt); if (b) b.click(); return !!b; }, [n, txt]); return ok; };
  // copier la partie dans l'emplacement 2 : il devient actif
  const other = slot0 === 2 ? 1 : 2;
  if (await clickText(other, 'Copier la partie ici') && await slotOf() === other && JSON.parse(await kvSlot(other)).club.name === JSON.parse(SAV).club.name) seen.add('clic-sauvegardes-copier'); else problems.push('Sauvegardes : copie mal faite');
  await check('après la copie', 'saves');
  // supprimer l'ancien emplacement (plus actif) : un premier clic demande confirmation, le second efface ; le 3 reste
  await clickText(slot0, 'Supprimer'); const asked = await page.evaluate(() => document.querySelector('main').textContent.includes('Confirmer la suppression')) && !!(await kvSlot(slot0));
  await check('suppression demandée', 'saves');
  await clickText(slot0, 'Confirmer la suppression');
  if (asked && !(await kvSlot(slot0)) && !!(await kvSlot(3))) seen.add('clic-sauvegardes-supprimer'); else problems.push('Sauvegardes : suppression en deux temps ratée');
  await check('après la suppression', 'saves');
  // charger l'emplacement 3 (l'autre club) : il devient actif, sa partie est chargée, retour au bureau
  if (await clickText(3, 'Charger') && await slotOf() === 3 && await page.evaluate(() => window.__G().club.name === 'Autre <Club> & co' && !!document.querySelector('#go'))) seen.add('clic-sauvegardes-charger'); else problems.push('Sauvegardes : chargement raté');
  await clearOv(); await page.click('[data-tab="saves"]');
  // exporter le code, le copier
  await page.click('#expgo');
  if (await page.evaluate(() => { const t = document.querySelector('#exptxt'); return t && JSON.parse(t.value).club.name === window.__G().club.name; })) seen.add('clic-sauvegardes-code'); else problems.push('Sauvegardes : code exporté absent');
  await check('après le code exporté', 'saves');
  await page.click('#expcopy');
  if (await page.waitForFunction(() => /Copié|Sélectionné/.test(document.querySelector('#expcopy').textContent), null, { timeout: 3000 }).then(() => true, () => false)) seen.add('clic-sauvegardes-copier-code'); else problems.push('Sauvegardes : copie du code sans effet');
  // télécharger : un fichier .json au nom du club
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }).catch(() => null), page.click('#expfile')]);
  if (dl && /^tribune-.+-\d{4}\.json$/.test(dl.suggestedFilename())) seen.add('clic-sauvegardes-fichier'); else problems.push('Sauvegardes : téléchargement raté ' + (dl && dl.suggestedFilename()));
  // importer : code invalide (message), fichier invalide (message), puis un code valide (la partie remplace l'actuelle)
  await page.fill('#imptxt', 'pas un code'); await page.click('#impgo');
  let m1 = await page.evaluate(() => document.querySelector('#impmsg').textContent);
  // du JSON qui n'est pas une partie : refusé aussi, la partie reste
  await page.fill('#imptxt', '{"annee":2030}'); await page.click('#impgo');
  if (await page.evaluate(() => document.querySelector('#impmsg')?.textContent !== 'Code invalide.' || window.__G().club.name !== 'Autre <Club> & co')) m1 = 'JSON sans partie accepté';
  await page.setInputFiles('#impfile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"rien":1}') });
  const m2 = await page.waitForFunction(() => document.querySelector('#impmsg').textContent === 'Fichier invalide.', null, { timeout: 3000 }).then(() => 'Fichier invalide.', () => '');
  if (m1 === 'Code invalide.' && m2) seen.add('clic-sauvegardes-import-invalide'); else problems.push(`Sauvegardes : messages d'import ${m1} / ${m2}`);
  await check('après les imports invalides', 'saves');
  const sav2 = JSON.parse(SAV); sav2.club.name = 'Club Importé'; delete sav2.saved;
  await page.fill('#imptxt', JSON.stringify(sav2)); await page.click('#impgo');
  if (await page.evaluate(() => window.__G().club.name === 'Club Importé' && !!document.querySelector('#go') && JSON.parse(window.__kv('tribune-slot-' + window.__legacy.slot())).club.name === 'Club Importé')) seen.add('clic-sauvegardes-import'); else problems.push('Sauvegardes : import du code raté');
  await clearOv(); await page.click('[data-tab="saves"]');
  // écran de création (la partie reste dans son emplacement)
  await page.click('#newgame');
  if (await page.evaluate(() => !window.__G() && !!document.querySelector('#start') && !!window.__kv('tribune-slot-' + window.__legacy.slot()))) seen.add('clic-sauvegardes-nouvelle'); else problems.push('Sauvegardes : écran de création non affiché');
} catch (e) { problems.push('Sauvegardes : ' + String(e.message || e).split('\n')[0]); }
// Match en direct, en dernier (l'horloge de la page devient simulée) : deux matchs vus pendant la saison, l'un à domicile avec des
// buts des deux côtés si possible, l'autre à l'extérieur. Le premier minute par minute (110 ms) : la fenêtre comparée à l'ancienne,
// le flash du dernier but montré 1,5 s (13 minutes) ; « Match suivant ». Le second : Accélérer (25 ms la minute), Aller au coup de
// sifflet (sans flash), « Continuer » ferme la fenêtre.
try {
  const ms = [...liveRec.values()].map(x => JSON.parse(x));
  const goals = (L, me) => L.evs.some(e => e.t === 'goal' && !!e.me === me);
  const A = ms.find(L => L.home && goals(L, true) && goals(L, false) && L.evs.some(e => e.t === 'goal' && e.m < 80)) || ms.find(L => L.home) || ms[0];
  const B = ms.find(L => !L.home && L !== A) || ms.find(L => L !== A);
  if (!A || !B) throw new Error(`pas assez de matchs vus en direct (${ms.length})`);
  await page.evaluate(sav => { window.__set(() => JSON.parse(sav)); window.__legacy.tab('bureau'); window.__legacy.liveQ().length = 0; window.__render(); }, LIVE_SAV);
  // horloge simulée et arrêtée : elle n'avance que par runFor (sinon le temps réel s'y ajoute)
  await page.clock.install(); await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000);
  await page.evaluate(([a, b]) => { window.__legacy.liveQ().push(a, b); window.__render(); }, [A, B]);
  const state = () => page.evaluate(() => { const g = document.querySelector('#lgoal'); return { m: parseInt(document.querySelector('#lvm').textContent), hidden: g.hidden, cls: g.className, txt: g.textContent }; });
  let flashes = 0;
  for (let k = 0; k <= 90; k++) {
    if (k) await page.clock.runFor(110);
    const st = await state();
    if (st.m !== k) { problems.push(`Direct : minute ${st.m} au lieu de ${k}`); break; }
    await liveCheck('direct minute ' + k, k, false);
    // flash : le dernier but marqué depuis moins de 1,5 s (minute du but à 13 minutes près)
    const g = A.evs.filter(e => e.t === 'goal' && e.m <= k).pop(), on = !!g && (k - g.m) * 110 < 1500;
    const want = on ? { hidden: false, cls: g.me ? 'me' : '', txt: 'BUT !' + g.txt.replace('But de ', '') } : null;
    if (on) flashes++;
    if (on ? (st.hidden || st.cls !== want.cls || st.txt !== want.txt) : !st.hidden) { problems.push(`Direct, minute ${k} : flash ${JSON.stringify(st)} au lieu de ${JSON.stringify(want)}`); break; }
    if (problems.length >= 3) break;
  }
  if (flashes) seen.add('live:flash');
  // les rendus de l'écran ne remettent pas le match à zéro
  await page.evaluate(() => { window.__render(); window.__render(); });
  if ((await state()).m === 90) seen.add('live:rendu'); else problems.push('Direct : un rendu a remis le match à zéro');
  await page.click('#lvnext');
  if ((await state()).m === 0 && await page.evaluate(() => window.__legacy.liveQ().length === 1)) seen.add('clic-live-suivant'); else problems.push('Direct : « Match suivant » sans effet');
  await liveCheck('second match', 0, false);
  await page.clock.runFor(110 * 5);
  await page.click('#lvfast'); await page.clock.runFor(25 * 10);
  if ((await state()).m === 15) seen.add('clic-live-accélérer'); else problems.push(`Direct : accéléré, minute ${(await state()).m} au lieu de 15`);
  await liveCheck('second match accéléré', 15, false);
  const before = await state();
  await page.click('#lvskip');
  const after = await state();
  // au coup de sifflet demandé : pas de flash pour les buts découverts d'un coup (le flash en cours, s'il y en a un, reste)
  if (after.m === 90 && (after.hidden || after.txt === before.txt)) seen.add('clic-live-sifflet'); else problems.push(`Direct : coup de sifflet ${JSON.stringify(after)}`);
  await liveCheck('second match, coup de sifflet', 90, true);
  await page.click('#lvnext');
  if (await page.evaluate(() => !document.querySelector('.modal.live') && !!document.querySelector('main') && !window.__legacy.liveQ().length)) seen.add('clic-live-continuer'); else problems.push('Direct : « Continuer » ne ferme pas la fenêtre');
} catch (e) { problems.push('Direct : ' + String(e.message || e).split('\n')[0]); }
await browser.close();
const need = ['forcé-fiche-club-titré', 'forcé-primes de match versées', 'forcé-fiche-nôtre avec clauses', 'forcé-négo-club avec intéressement', 'forcé-négo-club, joueur clé, intéressement', 'forcé-négo-joueur, toutes les clauses',
  'forcé-négo-prolongation, part variable', 'forcé-négo-joueur, clauses en Ligue 1', 'clic-négo-intéressement', 'clic-négo-clauses', 'forcé-consigne-derby', 'forcé-consigne-derby consigne', 'forcé-consigne-derby consigne contraire', 'forcé-consigne-derby consigne périmée', 'forcé-consigne-coupe quarts', 'forcé-consigne-match ordinaire', 'clic-consigne-prud', 'clic-consigne-pres', 'clic-consigne-rot', 'clic-consigne-aucune',
  'dossier-choix', 'dossier-réponse', 'dossier-conférence', 'dossier-dernier-jour', 'adversaire', 'dernier-match', 'alertes', 'direct', 'sans-direct', 'L', 'I', 'forcé-P', 'forcé-C', 'forcé-END', 'forcé-après',
  'finances:historique', 'finances:courbe', 'finances:sans-courbe', 'finances:abonnés', 'finances:dette', 'finances:sans-dette', 'finances:remboursable', 'finances:capital-levé', 'finances:dncg', 'finances:loyer', 'finances:propriétaire', 'ratio-79', 'ratio-81', 'ratio-84', 'ratio-86', 'forcé-recruteurs salariés',
  'clic-#loan', 'clic-#repay', 'clic-#capr', 'clic-prix',
  ...['trous', 'courbe', 'prolonger', 'blessé', 'suspendu', 'en-vente', 'imposé', 'fin-contrat', 'international', 'joueur-prêté', 'effectif-court', 'candidats', 'prêter', 'mercato-prêt-23', 'intérim', 'buteur', 'moyenne'].map(x => 'effectif:' + x),
  ...['ouvert', 'fermé', 'libres', 'aucun-libre', 'dncg', 'étranger', 'intéressé', 'réticent', 'négocier-désactivé', 'négocier-actif'].map(x => 'mercato:' + x),
  ...['licence-ok', 'licence-ko', 'chantiers', 'complet', 'une-journée', 'travaux', 'toit', 'couverte', 'découverte', 'niveau-max', 'propriétaire', 'loyer', 'rachat-possible', 'rachat-impossible'].map(x => 'stade:' + x),
  ...['libre', 'tout-signé', 'risque-contrat', 'risque-offre', 'sans-offre', 'concurrence-faite', 'concurrence-possible', 'part-boutique', 'prime-victoire', 'prime-montée', 'une-saison', 'maillot-signé'].map(x => 'sponsors:' + x),
  ...['grand-tacticien', 'tacticien', 'fidèle', 'style-ok', 'style-ko', 'style-moyen', 'convient', 'prête-mal', 'trous', 'vide', 'sans-remplaçant', 'remplaçant-blessé', 'remplaçant-suspendu',
    ...Object.keys(JSON.parse(readFileSync('data/football.json', 'utf8')).FS).map(f => 'f-' + f)].map(x => 'tactique:' + x), 'clic-tactique-terrain', 'clic-tactique-remplaçant', 'tactique-tac-57', 'tactique-tac-58', 'tactique-tac-71', 'tactique-tac-72', 'tactique-seuil-ok', 'tactique-seuil-ko',
  ...['devise', 'sans-devise', 'sponsor-maillot', 'maillot-nu', 'couleurs-liste', 'couleurs-hors-liste', 'puces'].map(x => 'identite:' + x), 'clic-identité-motif', 'clic-identité-couleurs', 'clic-identité-devise',
  ...['fermé', 'ouvert', 'joueurs', 'aucun', 'page-pleine', 'page-suivante', 'page-précédente', ...['r', 'age', 'pe', 'val', 'w', 'ct'].flatMap(k => ['tri-' + k + '-desc', 'tri-' + k + '-asc']),
    ...['all', 'G', 'D', 'M', 'A', ...Object.keys(JSON.parse(readFileSync('data/football.json', 'utf8')).ROLES)].map(k => 'poste-' + k), ...['2', '1', '0', '-1', '-2'].map(d => 'div-' + d),
    'fin-contrat', 'nationalité', 'valeur-max', 'âge', 'note-min', 'comparer-1', 'comparer-2', 'libre', 'étranger', 'comparé', 'négocier-désactivé', 'négocier-actif'].map(x => 'recherche:' + x),
  ...['aucun-recruteur', 'recruteurs-2', 'recruteurs-3', 'sans-mission', 'une-journée', 'journées', 'zone-loc', 'zone-af', 'zone-sa', 'zone-ee', 'zone-be', 'candidats', 'chercher-désactivé',
    'engager-désactivé', 'rapports', 'aucun-rapport', 'négocier-désactivé', 'négocier-actif', 'fermé', 'expire-1'].map(x => 'recrutement:' + x),
  ...['chercher', 'engager', 'zone', 'renvoyer', 'écarter', 'négocier'].map(x => 'clic-recrutement-' + x),
  ...['jeunes', 'vide', 'U11', 'U12', 'U13', 'U14', 'U15', 'U16', 'U17', 'dernière-année', 'centre-0', 'centre-1', 'centre-2', 'centre-3', 'pleine', 'GB', 'DEF', 'MIL', 'ATT'].map(x => 'académie:' + x),
  'clic-académie-contrat', 'clic-académie-libérer',
  ...['blessés', 'aucun-blessé', 'spécialiste-possible', 'vu-spécialiste', 'une-semaine', 'blessure-sans-nom', 'fatigués', 'frais', 'fragile-un-match', 'fragile-matchs', 'niveau-max', 'niveau-1', 'sans-compteur'].map(x => 'infirmerie:' + x),
  'forcé-retours fragiles sans fatigue', 'forcé-Ligue 1, un blessé', 'clic-infirmerie-kinés', 'clic-infirmerie-spécialiste', 'clic-infirmerie-fiche',
  ...['div-0', 'div-1', 'div-2', 'rang-0', 'rang-1', 'rang-n', 'play-offs', 'coupe-vide', 'coupe-qualifié', 'coupe-éliminé', 'europe-en-course', 'europe-terminée', 'trophées', 'titre-1', 'titres', 'coupe-1', 'coupes',
    'buteur', 'saison-sans-buteur', 'première-saison', 'rival', 'niveau-tiret', 'club-sorti'].map(x => 'compétitions:' + x), 'clic-compétitions-0', 'clic-compétitions-2', 'forcé-play-offs sans résultat',
  'clubs:rival', 'clubs:sans-rival', 'clubs:trois-divisions', 'forcé-niveaux égaux', 'clic-clubs-fiche',
  ...['nouvelles', 'sans-nouvelle', 'plus-de-25', 'div-0', 'div-1', 'div-2'].map(x => 'actualité:' + x), 'forcé-budgets égaux',
  ...['allié', 'ennemi', 'neutre', 'souvenirs', 'sans-souvenir', 'souvenir-positif', 'souvenir-négatif'].map(x => 'personnages:' + x), 'forcé-personnages-seuils bas', 'forcé-personnages-sans-rival',
  ...['devise', 'sans-devise', 'trophées', 'sans-trophée', 'record-vide', 'records', 'légendes', 'sans-légende', 'hommage-rendu', 'hommage-possible', 'au-club', 'classements-pleins', 'saisons', 'première-saison', 'buteur'].map(x => 'histoire:' + x), 'clic-histoire-hommage',
  ...['vide', 'pleins', 'confirmer', 'code', 'sans-date'].map(x => 'sauvegardes:' + x),
  ...['copier', 'supprimer', 'charger', 'code', 'copier-code', 'fichier', 'import-invalide', 'import', 'nouvelle'].map(x => 'clic-sauvegardes-' + x),
  ...['devise', 'mercato', 'erreur', 'dncg', 'dncg-interdiction', 'jauge-basse', 'rival', 'division-0', 'division-1', 'division-2', 'pleine-largeur'].map(x => 'cadre:' + x), 'clic-menu',
  ...['domicile', 'extérieur', 'spectateurs', 'homme-du-match', 'suivant', 'continuer', 'but-pour', 'but-contre', 'carton', 'changement', 'occasion', 'flash', 'rendu', 'multiplex'].map(x => 'live:' + x),
  ...['suivant', 'continuer', 'accélérer', 'sifflet'].map(x => 'clic-live-' + x),
  ...['nôtre', 'autre', 'imposé', 'titulaire', 'en-vente', 'blessé', 'international', 'formé', 'arrivé', 'poste2', 'libre', 'intérêt', 'historique', 'rechute', 'sans-blessure', 'huit-blessures', 'prêt', 'négocier', 'prolonger', 'laisser', 'imposer-désactivé', 'retirer', 'disparu-fiche-club', 'intérêt-haut', 'intérêt-moyen', 'intérêt-bas', 'intérêt-50-54', 'intérêt-neutre'].map(x => 'fiche:' + x),
  ...['stage-club', 'stage-player', 'stage-done', 'prolongation', 'libre', 'hors-norme', 'échelonné', 'essai', 'message', 'rival', 'intérêt', 'poste2', 'fini-sans-joueur', 'durée-1', 'durée-3', 'durée-4', 'disparu'].map(x => 'négo:' + x),
  ...['échelonné', 'échelonné-retiré', 'offre-club', 'hors-norme', 'durée', 'offre-joueur', 'abandonner', 'à-côté', 'à-côté-en-cours'].map(x => 'clic-négo-' + x),
  ...['ouverte', 'rival', 'prêté', 'titulaire', 'div-0', 'div-1', 'div-2', 'disparu'].map(x => 'fiche-club:' + x), 'clic-fiche-club-joueur', 'clic-fiche-club-fermer',
  ...['ouverte', 'attributs-différents', 'meilleur', 'égalité', 'un-an', 'disparu'].map(x => 'comparaison:' + x), 'clic-comparaison-fermer',
  ...['tuto', 'célébration', 'objectif', 'podium', 'abonnements', 'europe', 'bilan', 'appel', 'national-2', 'fin', 'une-saison', 'titres', 'un-titre', 'coupes', 'une-coupe'].map(x => 'fenêtre:' + x),
  ...['finirTuto', 'fermerCelebration', 'annoncerObjectif0', 'annoncerObjectif1', 'annoncerObjectif2', 'lancerAbonnements0', 'lancerAbonnements1', 'lancerAbonnements2', 'faireAppel', 'saisonNationale2', 'nouvelleSaison', 'recommencer-national-2', 'recommencer-fin'].map(x => 'clic-fenêtre-' + x),
  ...['imposer', 'laisser', 'liste', 'prolonger', 'fermer', 'à-côté', 'négocier'].map(x => 'clic-fiche-' + x),
  'recherche-multiple-de-40', ...['poste', 'âge min', 'âge max', 'note min', 'valeur max', 'championnat', 'nationalité', 'fin de contrat', 'tri', 'tri-inverse', 'page-suivante', 'page-précédente', 'comparer', 'décocher', 'vider', 'fiche', 'négocier'].map(x => 'clic-recherche-' + x),
  'clic-signer', 'clic-concurrence', 'clic-stade-équipement', 'clic-stade-agrandir', 'clic-stade-couvrir', 'clic-stade-racheter',
  'mfiltre-G', 'clic-mfiltre', 'clic-fiche-mercato', 'clic-négocier', 'filtre-G', 'filtre-D', 'filtre-M', 'filtre-A', 'clic-#cands', 'clic-engager', 'clic-filtre', 'clic-fiche', 'clic-Prolonger', 'clic-Libérer'];
for (const s of need) if (!seen.has(s)) problems.push(`situation jamais vue : ${s}`);
if (errors.length) problems.push('erreurs : ' + errors.join(' | '));
if (n < 100) problems.push(`trop peu de comparaisons (${n})`);
if (problems.length) { console.log('ÉCHEC  onglets Svelte :\n  - ' + problems.join('\n  - ') + `\n  (vu sur ${n} étapes, graine ${SEED}, arrêt : ${stop} : ${[...seen].sort().join(', ')})`); process.exit(1); }
console.log(`OK : onglets Svelte (${TABS.join(', ')}) identiques aux anciens sur ${n} comparaisons (${[...seen].sort().join(', ')})`);
