// Exécute le jeu tel qu'il est assemblé pour le navigateur (portage TypeScript + src/legacy/bridge.js) dans Node, sans
// navigateur, grâce au module vm. Sert au banc d'équilibrage rapide (scripts/balance-node.ts), aux empreintes
// (scripts/fingerprint.ts --built) et aux tests de l'interface (tests/unit/bridge.test.ts, actions.test.ts).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { dataPrelude } from './data.mjs';
import { bundle } from './bundle.mjs';

const read = (f: string) => readFileSync(new URL(`../src/legacy/${f}`, import.meta.url), 'utf8');

/**
 * Charge des fichiers de src/legacy dans un contexte isolé.
 * - rnd : source de hasard (Math.random du jeu), modifiable ensuite par setRandom
 * - extra : code ajouté à la fin, dans le même bloc (il voit G, setup, etc.)
 * - expose : noms rendus accessibles depuis Node
 */
function runLegacy(files: string[], extra: string, expose: string[], before = '') {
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

/** Quelques fonctions de calcul définies dans ui.js dont la logique du jeu a besoin (extraites, pas recopiées) */
function uiHelpers(): string {
  const ui = read('ui.js').split('\n');
  return [/^const act=/, /^const avgOppS=/, /^function aboSales\(/].map(re => {
    const l = ui.find(x => re.test(x));
    if (!l) throw new Error(`ui.js : définition introuvable (${re}) — le banc Node doit être mis à jour`);
    return l;
  }).join('\n');
}

/** Le jeu assemblé (scripts/build.mjs) sans interface : render() neutralisé, plus le bot (scripts/bot.js).
 * expose : noms en plus pour les tests ; hook : code ajouté à la fin (pour espionner une fonction) */
export function loadBuilt(expose: string[] = [], hook = '') {
  const stubs = 'function render(){}\n' + uiHelpers() + '\n' + readFileSync(new URL('./bot.js', import.meta.url), 'utf8') + '\n' + hook;
  return runLegacy(['bridge.js', 'visuals.js'], stubs, ['botStep', 'botSnap', ...expose], bundle());
}
