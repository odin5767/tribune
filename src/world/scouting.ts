// Rapports des recruteurs. Portage fidèle de season.js (scoutFind), même ordre de tirages au hasard.
// La base de vrais joueurs (importée par CSV dans le navigateur) n'est pas encore prise en charge :
// sans elle, l'original invente les joueurs étrangers, comme ici.
import type { GameState, Player, Scout, ScoutReport } from '../types.ts';
import { EUC, LVL } from '../data/football.ts';
import { REG } from '../data/economy.ts';
import { cl, pick, R, random, RI } from '../util/random.ts';
import { genPlayer, wageOf } from './players.ts';

/**
 * Un joueur repéré par le recruteur s dans sa région : en France (L3 et L2, au niveau de notre division ±6,
 * jeune ou en fin de contrat), sinon un joueur étranger inventé (plus jeune et plus prometteur selon la région).
 * Les fourchettes de note et de potentiel sont d'autant plus larges que le recruteur est faible ;
 * un recruteur de niveau 1-2 se trompe franchement une fois sur trois.
 */
export function scoutFind(g: GameState, s: Scout): ScoutReport | null {
  const rg = REG[s.reg!], L = LVL[g.div];
  let p: Player, cid: string, club: string;
  if (s.reg === 'loc') {
    const cands: [Player, string][] = [];
    g.L.forEach((ids, dv) => {
      if (dv > g.div) return;
      ids.forEach(id => {
        if (id === 'ME') return;
        g.clubs[id].sq.forEach(q => { if (q.r >= L - 6 && q.r <= L + 6 && !q.lo && (q.age <= 24 || q.ct <= 1)) cands.push([q, id]); });
      });
    });
    if (!cands.length) return null;
    [p, cid] = pick(cands);
    club = g.clubs[cid].n;
  } else {
    const young = random() < rg.y;
    p = genPlayer(g.div, null, young);
    p.r = Math.round(cl(p.r + rg.rb! + R(-2, 2) + s.lv * .6, 30, 95));
    p.pot = Math.round(cl(Math.max(p.r, p.pot + rg.pb! + (young ? RI(0, 6) : 0) + s.lv), 30, 95));
    p.nat = pick(rg.nat!);
    p.w = Math.round(wageOf(p) * .7 / 1e3) * 1e3;
    club = pick(EUC);
    p.club = club; cid = 'ABR'; g.abroad.push(p);
  }
  const w = 2 * (6 - s.lv) + 1, miss = s.lv <= 2 && random() < .3 ? (random() < .5 ? -w : w) : 0;
  const rl = p.r - RI(0, w - 1) + miss, pl = p.pot - RI(0, w + 1) + miss;
  return { p, cid, club, disc: rg.pm, rl, rh: rl + w - 1, pl, ph: pl + w + 1, by: s.n, lv: s.lv, reg: s.reg!, wk: 0 };
}
