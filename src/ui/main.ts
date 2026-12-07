// Interface en Svelte (étape 3), assemblée par scripts/svelte.mjs dans la variable globale `SV`.
// La racine (App.svelte) possède #app : sans partie, l'écran de création (Creation.svelte) ; sinon, en attendant leur
// passage en composants, les anciens écrans de ui.js (leur HTML, recréé à chaque render(), comme l'ancien innerHTML).
import { flushSync, mount } from 'svelte';
import App from './App.svelte';
import { ui } from './state.svelte.js';

/** Ce que ui.js donne aux composants : l'état (en lecture), les actions nommées et les quelques gestes de l'interface */
export interface Ctx {
  readonly G: unknown;
  readonly setup: any;
  /** Emplacement de sauvegarde choisi, base de vrais joueurs enregistrée, message d'alerte */
  readonly slot: number; readonly db: any; readonly alert: string;
  /** Les parties des emplacements 1 à 3 (null : libre) */
  slots(): ({ club: { name: string }; div: number; year: number; saved?: number } | null)[];
  A: Record<string, (...a: any[]) => any>;
  /** Redessine après une action */
  refresh(): void;
  chooseSlot(n: number): void; loadSlot(n: number): void; dbClear(): void; importCSV(f: File): void; start(): void;
  /** HTML des anciens écrans (partie en cours) */
  shellHTML(): string;
  crestSVG(o: Record<string, unknown>, sz: number): string; initials(name: string): string; money(x: number): string;
  PROF: { t: string; d: string; cash: number; debt: number; cap: number }[];
  COLS: [string, string][]; DIV: { n: string }[];
  /** Éléments du blason : [titre, clé, noms] */
  CRN: [string, string, string[]][];
}

let app: unknown = null;
/** Premier appel : monte l'interface dans target ; ensuite, redessine. Toujours synchrone (flushSync) : l'ancien code
 * lit parfois le DOM juste après render(). */
export function draw(target: HTMLElement, ctx: Ctx): void {
  if (!app) app = mount(App, { target, props: { ctx } });
  else ui.ver++;
  flushSync();
}
