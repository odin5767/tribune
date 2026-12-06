// Le « président passif » du banc d'équilibrage, en TypeScript : il joue une partie entière avec le portage seul.
// Portage fidèle de scripts/bot.js (mêmes décisions, même ordre de tirages au hasard), pour comparer des parties
// complètes à l'original (npm run fingerprint -- --ts).
import type { GameState } from '../types.ts';
import { DIV } from '../data/football.ts';
import { random } from '../util/random.ts';
import { aboSales } from '../economy/finances.ts';
import { log } from '../world/ourclub.ts';
import { startNeg, type Neg } from '../world/negotiation.ts';
import type { Db } from '../world/market.ts';
import { act, E, genEvents, onNeg } from '../events/dossiers.ts';
import { DEFAULT_SETUP, newGame, startSeason } from './newgame.ts';
import { n2Season } from './seasonEnd.ts';
import { advance } from './advance.ts';

/** Partie du bot : l'état (null avant la création) et la dernière négociation ouverte par un dossier */
export interface BotGame { g: GameState | null; neg: Neg | null; db: Db | null }
export const botGame = (db: Db | null = null): BotGame => ({ g: null, neg: null, db });

/**
 * Un clic du bot. Ordre : nouvelle partie, tutoriel, célébration, bilan de saison, National 2, objectif « maintien »,
 * abonnements à 70 %, choix au hasard dans les dossiers, dossier suivant, Continuer.
 * Renvoie ce qui a été fait (ou 'over' / 'stuck').
 */
export function botStep(s: BotGame): string {
  // les dossiers qui ouvrent une négociation l'ouvrent vraiment (comme dans l'original, où elle reste ouverte à l'écran)
  onNeg((cid, id, disc) => { if (s.g) s.neg = startNeg(s.g, cid, id, disc) ?? s.neg; });
  if (!s.g) { s.g = newGame(DEFAULT_SETUP, s.db); return 'new'; }
  const G = s.g;
  G.opt!.live = false;                 // pas de match en direct
  if (G.actio < 40) G.actio = 40;      // le bot est passif : on empêche le renvoi pour observer le monde
  if (G.over) return 'over';
  if (G.tuto === 1) { G.tuto = 2; act(G); return 'tuto'; }
  if (G.celeb && G.celeb.length) { G.celeb.shift(); act(G); return 'celeb'; }
  const m = G.modal;
  if (m && m.k === 'season') { G.dncgApp = 0; startSeason(G, s.db); act(G); return 'ok'; }
  if (m && m.k === 'n2') { n2Season(G); act(G); return 'n2'; }
  if (m && m.k === 'obj' && !G.aboStep) {   // objectif maintien
    G.obj = 0; G.aboStep = 1; log(G, `Objectif annoncé : ${['maintien', 'top 8', G.div < 2 ? 'montée' : 'podium'][G.obj]}.`); act(G); return 'obj';
  }
  if (m && m.k === 'obj') {                  // abonnement à 70 % du prix
    const x = [.5, .7, .9][1], d = DIV[G.div], pr = Math.round(d.ref * x * 17), n = aboSales(G, x);
    G.abo = { n, rev: n * pr }; G.cash += n * pr; G.aboStep = 0; G.modal = null;
    log(G, `Campagne d’abonnements : ${n.toLocaleString('fr-FR')} abonnés à ${pr} €.`); genEvents(G); act(G); return 'abo';
  }
  if (m && m.k === 'over') return 'over';
  const ev = G.pending[0];
  if (ev && ev.out == null) {               // un choix au hasard parmi les réponses du dossier
    const chs = E[ev.id].ch(G, ev.c), i = Math.floor(random() * chs.length), c = chs[i];
    ev.out = c.f(ev.c) || ''; log(G, `${E[ev.id].t} : ${c.l.toLowerCase()}.`);
    if (G.actio <= 0) { G.over = 'Les actionnaires ont voté ta révocation.'; G.modal = { k: 'over' }; }
    act(G); return 'ch';
  }
  if (ev) { G.pending.shift(); act(G); return 'nd'; }
  if (!m && G.cal![G.ci!]) { advance(G, s.db); return 'go'; }
  return 'stuck';
}
