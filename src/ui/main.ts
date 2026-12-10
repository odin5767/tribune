// Interface en Svelte (étape 3), assemblée par scripts/svelte.mjs dans la variable globale `SV`.
// La racine (App.svelte) possède #app : sans partie, l'écran de création (Creation.svelte) ; sinon, le cadre (en-tête, menu,
// jauges, classement), l'onglet ouvert, le match en direct et les fenêtres, tous en composants.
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
  /** Les fenêtres à afficher (une négociation, une fiche ou une comparaison devenue impossible est d'abord fermée) */
  shell(): { modale: boolean; nego: boolean; fiche: boolean; cmp: boolean; club: boolean };
  /** Onglet ouvert */
  tab(): string;
  /** Matchs à montrer en direct (file d'attente) */
  readonly liveQ: unknown[];
  // Gestes (mêmes effets que les anciens gestionnaires de clics)
  goTab(k: string): void; go(): void; consigne(k: 'prud' | 'pres' | 'rot' | null): void; choose(i: number): void; nextDossier(): void; setLive(on: boolean): void;
  emprunter(): void; rembourser(): void; augmenterCapital(): void; fixerPrix(p: number): void;
  openSheet(id: string, cid?: string | null): void; setFlt(k: string): void; renew(id: string): void; lend(id: string): void; release(id: string): void;
  proposeCoaches(): void; hireCoach(i: number): void;
  setMflt(k: string): void; negotiate(cid: string, id: string): void;
  lancerChantier(k: string): void; agrandirTribune(st: string): void; couvrirTribune(st: string): void; racheterStade(): void;
  signerSponsor(k: string, id: string): void; mettreEnConcurrence(k: string): void;
  choisirBlason(k: string, v: number): void; choisirCouleurs(i: number): void; changerDevise(t: string): void;
  setSrch(k: string, v: string | number | boolean): void; sortBy(k: string): void; pageBy(d: number): void;
  toggleCmp(cid: string, id: string): void; openCmp(): void; clearCmp(): void;
  proposerRecruteurs(): void; embaucherRecruteur(i: number): void; renvoyerRecruteur(id: string): void; envoyerRecruteur(id: string, reg: string): void;
  negocierRapport(i: number): void; retirerRapport(i: number): void;
  signerJeune(id: string): void; libererJeune(id: string): void;
  ameliorerMedical(k: string): void; envoyerSpecialiste(id: string): void;
  setLtab(d: number): void; openClub(id: string): void; rendreHommage(i: number): void;
  matchSuivant(): void;
  finirTuto(): void; fermerCelebration(): void; annoncerObjectif(i: number): void; lancerAbonnements(i: number): void; nouvelleSaison(): void;
  faireAppel(): void; saisonNationale2(): void; recommencer(): void;
  offreClub(f: number): void; offreJoueur(f: number): void; dureeContrat(y: number): void; paiementEchelonne(on: boolean): void; clauseContrat(k: 'pv' | 'cd' | 'pu' | 'lib' | 'rv', v: number | boolean): void; fermerNegociation(tout: boolean): void;
  imposerTitulaire(id: string): void; fermerClub(): void; fermerComparaison(): void; listeTransferts(id: string): void; fermerFiche(): void;
  chargerEmplacement(n: number): void; copierVers(n: number): void; supprimerEmplacement(n: number): void; exporterCode(): void; telechargerPartie(): void;
  /** Texte du bouton après la copie */
  copierCode(): Promise<string>;
  /** Message d'erreur ('' : partie importée) */
  importerCode(txt: string): string; importerFichier(f: File): Promise<string>; nouvellePartie(): void;
  /** Aides de l'ancien code pour l'Effectif (joueurs, onze, entraîneurs) et filtre affiché (flt) */
  H: Record<string, any>;
  /** Calculs économiques de la partie (bridge.js) et taux de charges patronales */
  F: { eqShare(): number; rent(): number; medSal(): number; scoutSal(): number; acadCost(): number; wageBill(): number; infUpkeep(): number; CH: number };
  // Calculs et dessins de l'ancien code (lecture seule)
  table(div: number): { id: string; pts: number }[];
  nextOpp(): { id: string; n: string; s: number; home: boolean } | null;
  /** Raison qui fait du prochain match un gros match (consigne possible), ou null */
  grosMatch(): string | null;
  /** Consignes possibles (data/football.json) */
  CONS: Record<string, { n: string; h: string; contre: string[] }>;
  alerts(): [string, string, string][];
  /** Libellé d'une date du calendrier (HTML : peut contenir <b>) */
  entryLabel(e: unknown): string;
  myCrest(sz: number): string; crestOf(id: string, sz: number): string;
  fmtD(d: number): string; str(): number;
  /** Les dossiers du président (texte x en HTML) */
  E: Record<string, { from: string; t: string; x(c: unknown): string; ch(c: unknown): { l: string; h?: string }[] }>;
  crestSVG(o: Record<string, unknown>, sz: number): string; initials(name: string): string; money(x: number): string;
  PROF: { t: string; d: string; cash: number; debt: number; cap: number }[];
  COLS: [string, string][]; DIV: { n: string; [k: string]: any }[];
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
