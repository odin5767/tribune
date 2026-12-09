// Exécute l'ancien code (src/legacy) dans Node, sans navigateur, grâce au module vm.
// Sert aux tests d'équivalence (tests/legacy.ts) et au banc d'équilibrage rapide (scripts/balance-node.ts).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { dataPrelude } from './data.mjs';
import { bundle } from './bundle.mjs';

const read = (f: string) => readFileSync(new URL(`../src/legacy/${f}`, import.meta.url), 'utf8');

/**
 * Charge des fichiers de src/legacy dans un contexte isolé.
 * - rnd : source de hasard (Math.random de l'ancien code), modifiable ensuite par setRandom
 * - extra : code ajouté à la fin, dans le même bloc (il voit G, setup, etc.)
 * - expose : noms rendus accessibles depuis Node
 */
export function runLegacy(files: string[], extra: string, expose: string[], before = '') {
  let rnd: () => number = Math.random;
  const ctx = vm.createContext({ __rnd: () => rnd(), console });
  const tail = `\nglobalThis.__L={${expose.join(',')}};globalThis.__setG=g=>{G=g};globalThis.__getG=()=>G;`;
  // Données (data/*.json) d'abord, comme dans le jeu assemblé par scripts/build.mjs
  vm.runInContext('Math.random=()=>__rnd();\n' + dataPrelude() + before + files.map(read).join('\n') + '\n' + extra + tail, ctx, { filename: 'legacy.js' });
  const c = ctx as any;
  return {
    L: c.__L as Record<string, any>,
    setRandom: (f: () => number) => { rnd = f; },
    setG: (g: unknown) => c.__setG(g),
    getG: () => c.__getG(),
  };
}

/** act() et clampAll() de ui.js tels qu'ils étaient avant de passer par le portage (act de src/events/dossiers.ts) : pour l'ancien code */
const ORIG_ACT = 'function clampAll(){G.actio=cl(G.actio);G.supp=cl(G.supp);G.media=cl(G.media);G.morale=cl(G.morale,-5,5);G.coach.conf=cl(G.coach.conf);G.price=Math.max(5,G.price);G.sq.forEach(p=>{p.mor=cl(p.mor)})}\n'
  + 'const act=()=>{if(G.forced&&!S(G.forced))G.forced=null;clampAll();save();render()};\n';
/** Quelques fonctions de calcul définies dans ui.js dont la logique du jeu a besoin (extraites, pas recopiées) ; pour l'ancien
 * code (built = false), l'act() d'origine, car celui de ui.js appelle le portage */
function uiHelpers(built: boolean): string {
  const ui = read('ui.js').split('\n');
  const want = [...(built ? [/^const act=/] : []), /^const avgOppS=/, /^function aboSales\(/];
  const lines = want.map(re => {
    const l = ui.find(x => re.test(x));
    if (!l) throw new Error(`ui.js : définition introuvable (${re}) — le banc Node doit être mis à jour`);
    return l;
  });
  return (built ? '' : ORIG_ACT) + lines.join('\n');
}

/** Le jeu complet sans interface : toute la logique, render() et l'import CSV neutralisés, plus le bot.
 * expose : noms en plus pour les tests ; hook : code ajouté à la fin (pour espionner une fonction de l'ancien code) */
export function loadGame(expose: string[] = [], hook = '') {
  const files = ['core.js', 'visuals.js', 'engine.js', 'sim.js', 'season.js', 'events.js'];
  const stubs = 'function render(){}\n' + uiHelpers(false) + '\n' + readFileSync(new URL('./bot.js', import.meta.url), 'utf8') + '\n' + hook;
  return runLegacy(files, stubs, ['botStep', 'botSnap', ...expose]);
}

/** Le jeu tel qu'il est assemblé pour le navigateur (scripts/build.mjs) : portage TypeScript + jonction (bridge.js), sans
 * l'ancienne logique, joué par le même bot. Ses empreintes doivent être celles de loadGame (l'original). */
export function loadBuilt(expose: string[] = [], hook = '') {
  const stubs = 'function render(){}\n' + uiHelpers(true) + '\n' + readFileSync(new URL('./bot.js', import.meta.url), 'utf8') + '\n' + hook;
  return runLegacy(['bridge.js', 'visuals.js'], stubs, ['botStep', 'botSnap', ...expose], bundle());
}
