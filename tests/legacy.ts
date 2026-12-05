// Charge l'ancien code (src/legacy) dans Node, sans navigateur, pour comparer
// le portage TypeScript à l'original avec exactement la même suite de hasard.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const FILES = ['core.js', 'visuals.js', 'engine.js'];
/** Fonctions et constantes de l'ancien code rendues accessibles aux tests */
const EXPOSE = [
  // données
  'DIV', 'LVL', 'FN', 'LN', 'NATP', 'ROLES', 'RO_OFF', 'RO_MIX', 'NEAR', 'FS', 'FORM', 'STYL', 'STC', 'AK', 'AW', 'AP', 'COACH_STY', 'STY',
  // joueurs
  'pickRole', 'rl', 'fit', 'genOff', 'attrs', 'atv', 'baseVal', 'val', 'wageOf', 'mkP', 'genPlayer', 'genSquad', 'genCoach', 'pname',
  // composition
  'bestXI', 'styleRaw', 'styleFit', 'avgE', 'chooseForm', 'chooseSty', 'clubStr', 'genClub',
  // moteur
  'engine', 'oppSide',
];

export interface Legacy {
  [name: string]: any;
  /** Fixe la source de hasard de l'ancien code */
  setRandom(f: () => number): void;
  /** Remplace l'état global G de l'ancien code */
  setG(g: unknown): void;
}

export function loadLegacy(): Legacy {
  let rnd: () => number = Math.random;
  const ctx = vm.createContext({ __rnd: () => rnd(), console });
  const src = FILES.map(f => readFileSync(new URL(`../src/legacy/${f}`, import.meta.url), 'utf8')).join('\n');
  const tail = `\nglobalThis.__L={${EXPOSE.join(',')}};globalThis.__setG=g=>{G=g};`;
  vm.runInContext('Math.random=()=>__rnd();\n' + src + tail, ctx, { filename: 'legacy.js' });
  const L = (ctx as any).__L as Legacy;
  L.setRandom = f => { rnd = f; };
  L.setG = g => (ctx as any).__setG(g);
  return L;
}

/** Copie profonde « à la JSON » : retire les différences de prototype entre contextes vm */
export const plain = <T>(x: T): T => JSON.parse(JSON.stringify(x));
