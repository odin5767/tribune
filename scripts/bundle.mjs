// Assemble le portage TypeScript (src/**/*.ts) en un seul bloc de JavaScript pour le navigateur, sans outil de plus :
// TypeScript (déjà installé) traduit chaque fichier seul (types retirés, import → require), puis chaque module devient
// une fonction appelée à la première demande, comme dans Node (les imports croisés entre modules fonctionnent).
// Résultat : `var T=(function(){…})();` où T contient tout ce qu'exporte le fichier d'entrée.
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

/** entry : chemin depuis la racine du projet (ex. 'src/browser.ts') ; name : variable globale créée */
export function bundle(entry = 'src/browser.ts', name = 'T') {
  const mods = new Map();
  const key = f => relative(ROOT, f).replace(/\\/g, '/');
  const visit = file => {
    const k = key(file);
    if (mods.has(k)) return k;
    mods.set(k, '');
    let code;
    if (file.endsWith('.json')) code = 'module.exports=' + readFileSync(file, 'utf8') + ';';
    else {
      const out = ts.transpileModule(readFileSync(file, 'utf8'), {
        fileName: file,
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, removeComments: true },
      });
      code = out.outputText.replace(/require\("([^"]+)"\)/g, (_, spec) => {
        if (!spec.startsWith('.')) throw new Error(`${k} : import non relatif (${spec}) impossible dans le navigateur`);
        return `__req(${JSON.stringify(visit(resolve(dirname(file), spec)))})`;
      });
    }
    mods.set(k, code);
    return k;
  };
  const main = visit(resolve(ROOT, entry));
  const defs = [...mods].map(([k, c]) => `${JSON.stringify(k)}:function(module,exports,__req){${c}\n}`).join(',\n');
  return `var ${name}=(function(){"use strict";var defs={\n${defs}},cache={};`
    + 'function __req(k){var m=cache[k];if(m)return m.exports;m=cache[k]={exports:{}};defs[k](m,m.exports,__req);return m.exports}'
    + `return __req(${JSON.stringify(main)})})();\n`;
}
