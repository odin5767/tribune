// Succès du président (réglage G.opt.succ, posé par completer()) : des objectifs à débloquer au fil des saisons, vérifiés
// après chaque action (act) à partir de l'état de la partie (records, trophées, saisons, finances, stade). Un succès
// débloqué est gardé dans G.succ (id → saison) et annoncé dans le journal. Aucun tirage ; panneau dans l'onglet Histoire.
import type { GameState } from '../types.ts';
import { log } from '../world/ourclub.ts';

const esc = (s: string) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const tr = (g: GameState, f: (t: { t: string; ic: string }) => boolean) => (g.troph || []).some(f);
const L = (g: GameState) => g.last as any;

export type Succes = { id: string; t: string; d: string; cat: string; ok: (g: GameState) => boolean };

export const SUCCES: Succes[] = [
  // l'ascension
  { id: 'l2', cat: 'Ascension', t: 'Le monde d’en haut', d: 'Jouer en Ligue 2', ok: g => g.div >= 1 },
  { id: 'l1', cat: 'Ascension', t: 'L’élite', d: 'Jouer en Ligue 1', ok: g => g.div >= 2 },
  { id: 'remonte', cat: 'Ascension', t: 'Phénix', d: 'Remonter de National 2', ok: g => tr(g, t => /Remontée en Ligue 3/.test(t.t)) },
  { id: 'champ', cat: 'Ascension', t: 'Premier titre', d: 'Être champion d’une division', ok: g => tr(g, t => t.ic === 'league') },
  { id: 'france', cat: 'Ascension', t: 'Champion de France', d: 'Gagner la Ligue 1', ok: g => tr(g, t => t.t === 'Champion de France') },
  { id: 'coupe', cat: 'Ascension', t: 'Nuit au Stade de France', d: 'Gagner la Coupe de France', ok: g => tr(g, t => t.ic === 'cup') },
  { id: 'europe', cat: 'Ascension', t: 'Passeport européen', d: 'Jouer une coupe d’Europe', ok: g => !!g.eu },
  { id: 'eurotitre', cat: 'Ascension', t: 'Légende européenne', d: 'Gagner une coupe d’Europe', ok: g => tr(g, t => t.ic === 'eu') },
  // sur le terrain
  { id: 'derby', cat: 'Terrain', t: 'Maître de la ville', d: 'Gagner un derby par trois buts d’écart', ok: g => !!(g.rival && L(g) && L(g).oid === g.rival && L(g).us - L(g).th >= 3) },
  { id: 'carton', cat: 'Terrain', t: 'Festival', d: 'Gagner un match par cinq buts d’écart', ok: g => (g.rec?.win?.v || 0) >= 5 },
  { id: 'serie', cat: 'Terrain', t: 'Rouleau compresseur', d: 'Cinq victoires de suite', ok: g => (g.form5 || []).length >= 5 && g.form5.every(k => k === 'V') },
  { id: 'plein', cat: 'Terrain', t: 'Guichets fermés', d: 'Remplir son stade', ok: g => !!(L(g) && L(g).home && L(g).att && L(g).att >= g.cap) },
  { id: 'supp', cat: 'Terrain', t: 'Aimé du peuple', d: 'Supporters à 90 ou plus', ok: g => g.supp >= 90 },
  // la gestion
  { id: 'vente20', cat: 'Gestion', t: 'Vendeur d’or', d: 'Vendre un joueur 20 M€ ou plus', ok: g => (g.rec?.tout?.v || 0) >= 20e6 },
  { id: 'achat10', cat: 'Gestion', t: 'Coup de folie', d: 'Acheter un joueur 10 M€ ou plus', ok: g => (g.rec?.tin?.v || 0) >= 10e6 },
  { id: 'forme', cat: 'Gestion', t: 'Fait maison', d: 'Trois joueurs formés au club dans l’effectif', ok: g => g.sq.filter(p => p.aca).length >= 3 },
  { id: 'riche', cat: 'Gestion', t: 'Coffre-fort', d: 'Avoir 50 M€ en caisse', ok: g => g.cash >= 50e6 },
  { id: 'sain', cat: 'Gestion', t: 'Bon père de famille', d: 'Cinq saisons de suite sans déficit', ok: g => g.fin.length >= 5 && g.fin.slice(-5).every(f => f.rev >= f.exp) },
  { id: 'stade20', cat: 'Gestion', t: 'Bâtisseur', d: 'Un stade de 20 000 places', ok: g => g.cap >= 20000 },
  { id: 'stade40', cat: 'Gestion', t: 'Cathédrale', d: 'Un stade de 40 000 places', ok: g => g.cap >= 40000 },
  // la durée
  { id: 'mandat5', cat: 'Durée', t: 'Bien installé', d: 'Cinq saisons à la présidence', ok: g => g.hist.length >= 5 },
  { id: 'mandat10', cat: 'Durée', t: 'Président à vie', d: 'Dix saisons à la présidence', ok: g => g.hist.length >= 10 },
];

/** Débloque les succès atteints (réglage : rien sans lui) ; renvoie les nouveaux */
export function verifierSucces(g: GameState): Succes[] {
  if (!g.opt?.succ) return [];
  const done = (g.succ = g.succ || {}), neufs = SUCCES.filter(s => !done[s.id] && s.ok(g));
  for (const s of neufs) { done[s.id] = `${g.year}-${g.year + 1}`; log(g, `Succès débloqué : « ${s.t} » (${s.d.toLowerCase()}).`); }
  return neufs;
}

/** Panneau des succès (onglet Histoire) ; '' sans le réglage */
export function succesVue(g: GameState): string {
  if (!g.opt?.succ) return '';
  const done = g.succ || {}, nb = SUCCES.filter(s => done[s.id]).length;
  const cats = [...new Set(SUCCES.map(s => s.cat))];
  const carte = (s: Succes) => done[s.id]
    ? `<div class="sc-c ok"><span class="sc-m">★</span><div><b>${esc(s.t)}</b><small>${esc(s.d)} · ${esc(done[s.id])}</small></div></div>`
    : `<div class="sc-c"><span class="sc-m">?</span><div><b>${esc(s.t)}</b><small>${esc(s.d)}</small></div></div>`;
  return `<div class="panel" style="margin-top:18px"><h2>Succès du président · ${nb} / ${SUCCES.length}</h2>`
    + `<div class="bar" style="width:100%;margin:4px 0 10px"><i style="width:${Math.round(nb / SUCCES.length * 100)}%;background:var(--c1)"></i></div>`
    + cats.map(c => `<h3 class="sc-h">${c}</h3><div class="sc-g">${SUCCES.filter(s => s.cat === c).map(carte).join('')}</div>`).join('') + '</div>';
}
