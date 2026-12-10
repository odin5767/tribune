// Données du jeu (data/*.json) pour l'interface : chaque clé devient une constante JavaScript.
// Ex. data/divisions.json { "DIV": [...], "LVL": [...] } → const DIV=[...];const LVL=[...];
// Les clés qui commencent par « _ » (ex. _doc) sont des commentaires et sont ignorées.
// Utilisé par scripts/build.mjs (jeu), scripts/legacy-vm.ts (banc Node et tests).
import { readFileSync } from 'node:fs';

/** Fichiers de données, dans l'ordre où leurs constantes sont définies */
export const DATA_FILES = ['divisions.json', 'competitions.json', 'noms.json', 'football.json', 'club.json', 'sponsors.json', 'stade.json', 'villes.json'];

/** Lit un fichier de data/ */
export const readData = f => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));

/** Code JavaScript qui définit toutes les constantes de données, à placer en tête du jeu */
export function dataPrelude() {
  const seen = new Map();
  let js = '/* ---------- Données (générées depuis data/*.json) ---------- */\n';
  for (const f of DATA_FILES) {
    for (const [k, v] of Object.entries(readData(f))) {
      if (k.startsWith('_')) continue;
      if (!/^[A-Z][A-Z0-9_]*$/.test(k)) throw new Error(`data/${f} : « ${k} » n'est pas un nom de constante valide (MAJUSCULES)`);
      if (seen.has(k)) throw new Error(`data/${f} : « ${k} » est déjà défini dans data/${seen.get(k)}`);
      seen.set(k, f);
      js += `const ${k}=${JSON.stringify(v)};\n`;
    }
  }
  return js;
}
