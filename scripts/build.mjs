// Assemble le jeu jouable en un seul fichier : dist/index.html. Ordre : données (data/*.json), portage TypeScript
// (src/browser.ts, assemblé par bundle.mjs), interface Svelte (src/ui/, assemblée par svelte.mjs), jonction (src/legacy/bridge.js),
// puis l'ancienne interface (visuals.js, ui.js).
// L'ancienne logique (core.js, engine.js, sim.js, season.js, events.js) a été retirée : ses résultats restent, sous forme
// d'empreintes, la référence des tests (tests/unit/gold.ts).
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { dataPrelude } from './data.mjs';
import { bundle } from './bundle.mjs';
import { svelteBundle } from './svelte.mjs';
const D = new URL('../src/legacy/', import.meta.url);
const read = f => readFileSync(new URL(f, D), 'utf8');
// Ordre important : chaque fichier utilise les fonctions des précédents
export const ORDER = ['bridge.js', 'visuals.js', 'ui.js'];
/** Fichiers de l'application installable copiés tels quels de src/pwa dans dist (plus sw.js, marqué de la version) */
export const PWA_FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
export async function build({ expose = false } = {}) {
  // Les données d'abord : le portage et l'interface utilisent DIV, FS, STYL…
  const js = dataPrelude() + bundle() + await svelteBundle() + ORDER.map(f => read(f) + '\n').join('');
  const hook = expose ? 'window.__G=()=>G;window.__set=f=>{G=f(G)};window.__kv=k=>kvGet(k);window.__setup=()=>setup;window.__render=()=>render();window.__legacy={flt:k=>{flt=k},bureau:()=>bureau(),finances:()=>finances(),club:()=>club(),mercato:()=>mercato(),stade:()=>stade(),sponsors:()=>sponsors(),tactique:()=>tactique(),identite:()=>identite(),recherche:()=>recherche(),scout:()=>scout(),acad:()=>acad(),med:()=>med(),classement:()=>classement(),clubs:()=>clubs(),monde:()=>monde(),perso:()=>perso(),histoire:()=>histoire(),saves:()=>saves(),cadre:()=>cadreRef(),sheetV:()=>sheet,nego:()=>(!liveQ.length&&neg&&!G.modal)?negHTML():"",negV:x=>{neg=x},negG:()=>neg,clubSheet:x=>{clubSheet=x},clubSheetV:()=>clubSheet,modaleRef:()=>liveQ.length?"":modalHTML(),doA:(fn,...a)=>{A[fn](...a);act()},cmpFiche:()=>(!liveQ.length&&cmpOpen&&!G.modal)?cmpHTML():"",cmpOpenS:x=>{cmpOpen=x},cmpOpenV:()=>cmpOpen,clubFiche:()=>(!liveQ.length&&clubSheet&&!G.modal&&!sheet&&!neg)?clubHTML():"",fiche:()=>(!liveQ.length&&sheet&&!G.modal&&!neg)?sheetHTML():"",sheet:x=>{sheet=x},liveQ:()=>liveQ,liveRef:(m,skip)=>{const sv=live,L=liveQ[0];live={q:L,m,sp:1,skip:skip?1:0,g:L.evs.filter(e=>e.m<=m&&e.t=="goal").length};const d=document.createElement("div");d.innerHTML=liveHTML();document.body.prepend(d);try{liveDraw()}finally{d.remove();live=sv}return d.innerHTML},saveErr:t=>{saveErr=t},kv:(k,v)=>kvSet(k,v),slot:()=>SLOT,delAsk:n=>{delAsk=n},expTxt:t=>{expTxt=t},ltab:d=>{ltab=d},ltabV:()=>ltab,srch:o=>Object.assign(srch,o),cmp:a=>{cmp=a},cmpN:()=>cmp.length,mflt:k=>{mflt=k},tab:t=>{tab=t}};\n' : '';
  // version de test : les anciens écrans (tests/ref/ui-screens.js), référence de tests/onglets.mjs, après ui.js dont ils lisent l'état
  const ref = expose ? readFileSync(new URL('../tests/ref/ui-screens.js', import.meta.url), 'utf8') + '\n' : '';
  // application installable : le service worker n'est inscrit que sur un vrai site (http, https), pas en ouvrant le fichier
  const sw = "if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));\n";
  const html = read('head.html') + read('extra.css') + '<script>\n{\n' + js + ref + hook + sw + '}\n</script>\n</body>\n</html>\n';
  new Function(js + ref); // vérification de syntaxe : lève une erreur si un fichier est cassé
  return html;
}
// Lancé directement (node scripts/build.mjs) ? pathToFileURL gère Windows (\ et accents dans le chemin)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // dist repart de zéro : aucun fichier d'une construction précédente ne peut être publié par erreur
  rmSync(new URL('../dist/', import.meta.url), { recursive: true, force: true });
  mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
  const page = await build();
  writeFileSync(new URL('../dist/index.html', import.meta.url), page);
  writeFileSync(new URL('../dist/test.html', import.meta.url), await build({ expose: true }));
  // application installable (src/pwa) : manifeste, icônes, et service worker marqué de l'empreinte de la page (un nouveau cache à
  // chaque version du jeu)
  const PWA = new URL('../src/pwa/', import.meta.url), ver = createHash('sha256').update(page).digest('hex').slice(0, 12);
  for (const f of PWA_FILES) copyFileSync(new URL(f, PWA), new URL(`../dist/${f}`, import.meta.url));
  writeFileSync(new URL('../dist/sw.js', import.meta.url), readFileSync(new URL('sw.js', PWA), 'utf8').replace("'tribune-__VERSION__'", `'tribune-${ver}'`));
  console.log('OK  dist/index.html (jeu)  +  dist/test.html (version de test)  +  application installable (manifeste, icônes, sw.js)');
}
