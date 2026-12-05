// Sponsoring : offres, contrats, fin de saison. Portage fidèle de core.js (spBase … eqShare).
// Même ordre de tirages au hasard que l'original.
import type { GameState, SponsorDeal } from '../types.ts';
import { DIV } from '../data/football.ts';
import { BR, EQ, RISKY, SLOTS } from '../data/economy.ts';
import { cl, pick, R, random, RI, uid } from '../util/random.ts';
import { lv } from './stadium.ts';

/** Sponsoring total « normal » du club : division, éclairage, écran, médias, difficulté, Europe, supporters */
export function spBase(g: GameState): number {
  const d = DIV[g.div];
  return (1 + .04 * lv(g, 'ecl') + .02 * lv(g, 'ecr')) * d.sp * (.6 + g.media / 125) * [1.15, 1, .88][g.diff ?? 1]
    * (g.eu ? 1.25 : 1) * (.85 + g.supp / 330);
}

/** Une offre pour l'emplacement k (20 % de marques risquées, sauf équipementier et naming) */
export function spOffer(g: GameState, k: string): SponsorDeal {
  const base = spBase(g) * SLOTS[k].s, risky = k !== 'equip' && k !== 'naming' && random() < .2;
  const o: SponsorDeal = {
    id: uid(),
    b: k === 'equip' ? pick(EQ) : risky ? pick(RISKY) : pick(BR),
    a: Math.round(base * R(.75, 1.15) * (risky ? 1.4 : 1) / 1e3) * 1e3,
    y: RI(1, 3),
    risky,
  };
  const r = random();
  if (k === 'equip') o.share = Math.round(R(.1, .3) * 100) / 100;
  else if (r < .35) o.bon = { t: 'win', v: Math.round(base * .012 / 1e2) * 1e2 };
  else if (r < .6 && g.div < 2) o.bon = { t: 'up', v: Math.round(base * .5 / 1e3) * 1e3 };
  if (k === 'naming' && g.div === 0 && g.cap < 8000) o.a = Math.round(o.a * .5 / 1e3) * 1e3;
  if (k === 'naming' && g.inf && g.inf.own) o.a = Math.round(o.a * 1.2 / 1e3) * 1e3;
  return o;
}

/** Partenaires locaux (B2B) : dépend des médias et des loges */
export const spB2B = (g: GameState): number =>
  Math.round(DIV[g.div].sp * .12 * (.5 + g.media / 100) * (1 + g.loges * .25) / 1e3) * 1e3;

/** Total annuel : contrats en cours + partenaires locaux */
export const spTotal = (g: GameState): number =>
  Object.values(g.spons!.c).reduce((a, c) => a + (c ? c.a : 0), 0) + spB2B(g);

/** Trois offres pour chaque emplacement libre */
export function spOffers(g: GameState): void {
  for (const k of Object.keys(SLOTS)) g.spons!.off[k] = g.spons!.c[k] ? [] : [0, 1, 2].map(() => spOffer(g, k));
}

/** Premiers contrats (tous les emplacements sauf le naming, marques sûres) */
export function spInit(g: GameState): void {
  g.spons = { c: {}, off: {}, comp: {} };
  for (const k of Object.keys(SLOTS)) {
    if (k === 'naming') g.spons.c[k] = null;
    else {
      const o = spOffer(g, k);
      o.risky = false;
      if (BR.indexOf(o.b) < 0 && k !== 'equip') o.b = pick(BR);
      g.spons.c[k] = o;
    }
  }
  spOffers(g);
  g.sponsor = spTotal(g);
}

/**
 * Fin de saison : un an de moins sur chaque contrat (les marques risquées coûtent 2 points de médias),
 * nouvelles offres. Renvoie les contrats terminés (« maillot (Marque) ») ; l'original les écrit dans le journal.
 */
export function spSeason(g: GameState): string[] {
  const ended: string[] = [];
  for (const k of Object.keys(SLOTS)) {
    const c = g.spons!.c[k];
    if (c) {
      c.y--;
      if (c.risky) g.media = cl(g.media - 2);
      if (c.y <= 0) { ended.push(`${SLOTS[k].n.toLowerCase()} (${c.b})`); g.spons!.c[k] = null; }
    }
  }
  g.spons!.comp = {};
  spOffers(g);
  g.sponsor = spTotal(g);
  return ended;
}

/** Part des ventes de maillots reversée par l'équipementier */
export const eqShare = (g: GameState): number => (g.spons && g.spons.c.equip ? g.spons.c.equip.share || 0 : 0);
