// Assemblée générale des actionnaires (étape 6, réglage g.opt.ag), à chaque fin de saison en Ligue 3, 2 ou 1 : vote sur la
// gestion du président (confiance des actionnaires, objectif, trésorerie, supporters, poids de l'actionnaire principal),
// avertissement sous 50 %, révocation au deuxième vote perdu de suite. Puis un dossier « ag » : dividende demandé si la
// caisse est pleine, recapitalisation proposée si elle est dans le rouge (l'actionnaire principal prend du poids : les
// votes suivants seront plus durs), sinon présentation du projet.
import type { GameState } from '../types.ts';
import type { Dossier } from './dossiers.ts';
import { DIV } from '../data/football.ts';
import { cl, R } from '../util/random.ts';
import { money } from '../economy/finances.ts';
import { nm, rel } from './npc.ts';

/**
 * Vote de l'assemblée générale (appelé par seasonEnd, après l'objectif). Ajoute la ligne du bilan et le dossier « ag » ;
 * renvoie le motif de révocation au deuxième vote perdu de suite, sinon null.
 */
export function assemblee(g: GameState, met: boolean, lines: string[]): string | null {
  // la confiance des actionnaires (déjà touchée par l'objectif, juste avant) fait l'essentiel du vote
  const score = 78 + (g.actio - 50) * .6 + (met ? 3 : -3) + (g.cash < 0 ? -3 : 0) + (g.supp - 50) * .05 - 6 * (g.agp || 0) + R(-5, 5);
  const pct = Math.round(cl(score, 8, 96));
  if (pct < 50) {
    g.agl = (g.agl || 0) + 1;
    if (g.agl >= 2) {
      lines.push(`Assemblée générale : seulement ${pct} % des voix pour ta gestion, deuxième désaveu de suite.`);
      return 'Deuxième vote de défiance de l’assemblée générale : les actionnaires te démettent de tes fonctions.';
    }
    lines.push(`<b>Assemblée générale : ${pct} % des voix seulement pour ta gestion.</b> Avertissement : un deuxième vote perdu et c’est la porte.`);
  } else {
    g.agl = 0;
    if (pct >= 75) g.actio = cl(g.actio + 3);
    lines.push(`Assemblée générale : ${pct} % des voix approuvent ta gestion${pct >= 75 ? ', un plébiscite' : ''}.`);
  }
  g.pending.push({ id: 'ag', c: { pct, y: g.year } });
  return null;
}

/** Dividende demandé (caisse pleine) ou recapitalisation proposée (caisse dans le rouge), d'après le budget de la division */
export function agDemande(g: GameState): { k: 'div' | 'recap' | 'projet'; m: number } {
  const lo = DIV[g.div].bud[0];
  if (g.cash > lo * .3) return { k: 'div', m: Math.round(Math.min(g.cash * .12, lo * .1) / 1e4) * 1e4 };
  if (g.cash < 0) return { k: 'recap', m: Math.round(lo * .2 / 1e5) * 1e5 };
  return { k: 'projet', m: 0 };
}

export const agDossier: Dossier = {
  w: () => 0, from: g => `Conseil d’administration · ${nm(g, 'actio')}, actionnaire principal`, t: 'Assemblée générale',
  x: (g, c) => {
    const d = agDemande(g), v = `Vote sur ta gestion : ${c.pct} % pour.`;
    if (d.k === 'div') return `${v} La caisse est pleine : les actionnaires réclament un dividende de ${money(d.m)}.`;
    if (d.k === 'recap') return `${v} La trésorerie est dans le rouge. ${nm(g, 'actio')} propose de remettre ${money(d.m)} au capital… en échange de plus de poids dans les décisions.`;
    return `${v} Les actionnaires attendent ta feuille de route pour la saison.`;
  },
  ch: g => {
    const d = agDemande(g);
    if (d.k === 'div') return [
      { l: `Verser le dividende (${money(d.m)})`, h: 'Caisse ▼ · Actionnaires ▲▲', f: () => { g.cash -= d.m; g.actio += 6; rel(g, 'actio', 6, 'Dividende versé'); return 'Les actionnaires encaissent. Le prochain vote s’annonce paisible.'; } },
      { l: 'Tout réinvestir dans le club', h: 'Actionnaires ▼ · Supporters ▲', f: () => { g.actio -= 3; g.supp += 2; rel(g, 'actio', -4, 'Dividende refusé'); return '« L’argent du club reste au club. » Le kop applaudit, la salle beaucoup moins.'; } }];
    if (d.k === 'recap') return [
      { l: `Accepter la recapitalisation (+${money(d.m)})`, h: 'Caisse ▲▲ · Actionnaire principal plus exigeant', f: () => {
        g.cash += d.m; g.agp = (g.agp || 0) + 1; g.actio += 3; rel(g, 'actio', 5, 'Recapitalisation');
        return `${money(d.m)} au capital. ${nm(g, 'actio')} a désormais son mot à dire sur tout.`; } },
      { l: 'Refuser', h: 'Actionnaires ▼', f: () => { g.actio -= 5; rel(g, 'actio', -5, 'Recapitalisation refusée'); return 'Tu préfères rester maître chez toi. Les comptes, eux, restent dans le rouge.'; } }];
    return [
      { l: 'Présenter un projet ambitieux', h: 'Actionnaires ▲ · Supporters ▲', f: () => { g.actio += 3; g.supp += 1; return 'Diaporama, maquette du futur centre d’entraînement : la salle est conquise.'; } },
      { l: 'Faire profil bas', h: '—', f: () => 'Rapport lu, questions diverses, buffet. Rien à signaler.' }];
  },
};
