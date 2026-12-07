// Assemble l'interface Svelte (src/ui/) en un seul bloc de JavaScript pour le navigateur : `var SV=(function(){…})();`.
// rolldown (déjà installé avec Vitest, déclaré dans package.json) suit les imports et traduit le TypeScript ;
// le compilateur Svelte traduit les composants (.svelte) et les modules à runes (.svelte.js).
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import { compile, compileModule } from 'svelte/compiler';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

const sveltePlugin = {
  name: 'svelte',
  transform(code, id) {
    if (id.endsWith('.svelte')) {
      const r = compile(code, { filename: id, generate: 'client', css: 'injected', dev: false });
      return { code: r.js.code, map: r.js.map, moduleType: 'js' };
    }
    if (id.endsWith('.svelte.js')) {
      const r = compileModule(code, { filename: id, generate: 'client', dev: false });
      return { code: r.js.code, map: r.js.map };
    }
  },
};

/** entry : chemin depuis la racine du projet ; name : variable globale créée */
export async function svelteBundle(entry = 'src/ui/main.ts', name = 'SV') {
  const b = await rolldown({
    input: entry, cwd: ROOT, plugins: [sveltePlugin], logLevel: 'warn',
    resolve: { conditionNames: ['svelte', 'browser', 'import', 'default'] },
  });
  const { output } = await b.generate({ format: 'iife', name, minify: true });
  await b.close();
  return output[0].code + '\n';
}
