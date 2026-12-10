// Le bouton « Continuer » : une étape du calendrier de notre saison, puis tout ce qui en découle.
// Portage fidèle de sim.js (advance), même ordre de tirages au hasard, sans sauvegarde ni affichage.
import type { GameState, Line } from '../types.ts';
import { LVL } from '../data/football.ts';
import { cl, random, RI } from '../util/random.ts';
import { infInit, lv } from '../economy/stadium.ts';
import { mkP } from '../world/players.ts';
import { log, own, setForm, win } from '../world/ourclub.ts';
import { interim } from '../world/coach.ts';
import { aiBids, leverClauses, aiWindow } from '../world/transfers.ts';
import { refreshMarket, type Db } from '../world/market.ts';
import { genEvents } from '../events/dossiers.ts';
import { conferences, promesses } from '../events/presse.ts';
import { revendications } from '../events/supporters.ts';
import { deadline } from '../events/deadline.ts';
import { cupMine, euMine, intlBreak, playCup, playEu, playLeague } from './matchday.ts';
import { playoffs, playPO, poInvolved } from './playoffs.ts';
import { seasonEnd } from './seasonEnd.ts';

/**
 * Étape suivante (rien tant qu'un dossier, une fenêtre ou la fin de partie attend) : réserve si l'effectif tombe
 * sous 16, récupération physique, la journée elle-même (championnat, trêve, coupe, Europe, play-offs, fin de saison),
 * étapes qui ne nous concernent pas sautées (les play-offs des autres sont joués), ouverture et fermeture du mercato,
 * démission de l'entraîneur, révocation par les actionnaires, nouveaux dossiers (une trêve sur deux).
 */
export function advance(g: GameState, db: Db | null = null): void {
  if (g.pending.length || g.over || g.modal) return;
  const e = g.cal![g.ci!];
  if (!e) return;
  if (g.sq.length < 16) {
    const n = 16 - g.sq.length;
    for (let i = 0; i < n; i++) {
      const pos = (['G', 'D', 'D', 'M', 'M', 'A'] as Line[]).find(ps => g.sq.filter(p => p.pos === ps).length < ({ G: 2, D: 5, M: 5, A: 3 } as Record<Line, number>)[ps]) || 'M';
      const r = LVL[g.div] - RI(7, 11), p = mkP(pos, r, RI(18, 21), r + RI(4, 12));
      p.w = 25e3; p.ct = 1; p.aca = 1; p.from = 'réserve';
      own(g, p); g.sq.push(p);
    }
    log(g, `Effectif trop court : ${n} joueur${n > 1 ? 's' : ''} de la réserve rejoigne${n > 1 ? 'nt' : ''} le groupe pro.`);
    setForm(g);
  }
  g.sq.forEach(p => { p.fit = cl(p.fit! + 6 + g.med.kine + g.train * .7 + 2 * lv(g, 'mus'), 0, 100); });
  if (!g.inf) infInit(g);
  const wasWin = win(g), ci0 = g.ci!;
  if (e.t === 'L') playLeague(g, e as { r: number }, db);
  else if (e.t === 'I') intlBreak(g);
  else if (e.t === 'C') playCup(g, e as { k: number });
  else if (e.t === 'E') playEu(g, e as { k: string; md?: number });
  else if (e.t === 'PO') { playoffs(g); g.ci!++; seasonEnd(g); return; }
  else if (e.t === 'P') playPO(g, e.k as number);
  else if (e.t === 'END') { g.ci!++; seasonEnd(g); return; }
  if (g.prom) promesses(g, ci0);
  g.ci!++;
  for (;;) {
    const n = g.cal![g.ci!];
    if (!n) break;
    if ((n.t === 'C' && !cupMine(g, n)) || (n.t === 'E' && !euMine(g, n))) { g.ci!++; continue; }
    if (n.t === 'P' && !poInvolved(g, n.k as number)) { playPO(g, n.k as number); g.ci!++; continue; }
    if (n.t === 'END') { g.ci!++; seasonEnd(g); return; }
    break;
  }
  if (wasWin && g.cal![g.ci!] && !win(g)) log(g, 'Fin du mercato.');
  if (!wasWin && g.cal![g.ci!] && win(g)) { aiWindow(g); refreshMarket(g, db); log(g, 'Le mercato d’hiver ouvre ses portes.'); }
  if (g.coach.conf <= 0) {
    log(g, `${g.coach.n} démissionne avec fracas. L'adjoint assure l'intérim.`);
    g.coach = interim(g); setForm(g);
    g.morale = cl(g.morale - 2, -5, 5); g.media = cl(g.media - 5);
  }
  if (g.actio <= 0) { g.over = 'Les actionnaires ont voté ta révocation à l’unanimité moins une voix (la tienne).'; g.modal = { k: 'over' }; }
  else if (e.t !== 'I' || random() < .5) genEvents(g);
  // offres des clubs IA pour nos joueurs pendant le mercato (réglage : rien sans lui, aucun tirage au hasard)
  if (!g.over && g.cal![g.ci!] && win(g) && g.sq.some(p => p.k?.cl)) leverClauses(g);
  if (g.opt?.offres && !g.over && g.cal![g.ci!] && win(g)) aiBids(g);
  // conférences de presse (réglage : rien sans lui) ; promesses dont l'échéance est passée (mercato fermé…)
  if (g.prom) promesses(g, null);
  conferences(g);
  revendications(g);
  deadline(g);
}
