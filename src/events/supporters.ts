// Groupes de supporters (étape 6, réglage g.opt.grp) : ultras du kop, familles et abonnés, associations, chacun avec son
// humeur (g.grp). Après chacun de nos matchs, les humeurs suivent les résultats, le prix des places et l'humeur générale
// (g.supp). Effets : affluence (familles, tribune debout), ambiance (petit avantage du terrain selon les ultras ; grève des
// encouragements), banderoles et fumigènes (amende) dans le fil du match en direct. Un groupe mécontent présente une
// revendication (dossier « grp ») : prix des places, tribune debout, garder un joueur emblématique, confort, déplacements,
// résultats. Leviers : recevoir ses représentants, accorder, refuser.
import type { GameState, Player, Tribunes } from '../types.ts';
import type { Choice, Dossier } from './dossiers.ts';
import { DIV } from '../data/football.ts';
import { cl, random, RI } from '../util/random.ts';
import { money } from '../economy/finances.ts';
import { dm } from '../economy/stadium.ts';
import { esc, log, win } from '../world/ourclub.ts';
import { rel } from './npc.ts';

export type GrpK = 'u' | 'f' | 'a';
export const GRP: Record<GrpK, { n: string; d: string }> = {
  u: { n: 'Ultras du kop', d: 'Chants, tifos, fumigènes. Exigeants sur les résultats, le prix des places et l’âme du club.' },
  f: { n: 'Familles et abonnés', d: 'Ils remplissent le stade si le prix et le confort suivent.' },
  a: { n: 'Associations de supporters', d: 'Déplacements, vie du club, bénévoles. Sensibles au dialogue.' },
};
const KS: GrpK[] = ['u', 'f', 'a'];

/** Humeurs de départ, d'après l'humeur générale des supporters (aucun tirage) ; appelé par completer() */
export function grpInit(g: GameState): Tribunes {
  return { u: cl(Math.round(g.supp + 5)), f: cl(Math.round(g.supp)), a: cl(Math.round(g.supp)) };
}

const on = (g: GameState): Tribunes | null => (g.opt?.grp && g.grp) ? g.grp : null;

/** Ambiance : avantage du terrain en plus (ultras ; grève des encouragements) */
export function grpAmbiance(g: GameState): number {
  const t = on(g);
  return t ? (t.u - 50) / 50 * .6 + (t.deb ? .2 : 0) - (t.grv ? .8 : 0) : 0;
}

/**
 * Après notre match : humeurs (résultat, derby, prix des places, retour vers l'humeur générale), grève qui se poursuit,
 * banderoles et fumigènes (match à domicile). Renvoie les événements à montrer dans le fil du match en direct.
 */
export function grpMatch(g: GameState, home: boolean, rs: number, opp: string): { m: number; t: string; me: number; txt: string }[] {
  const t = on(g), evs: { m: number; t: string; me: number; txt: string }[] = [];
  if (!t) return evs;
  const derby = opp === g.rival ? 2 : 1, ref = DIV[g.div].ref;
  t.u += rs * 2 * derby; t.f += rs; t.a += rs;
  if (home && g.price > ref * 1.2) { t.f -= 1; t.u -= .5; }
  if (home && g.price < ref * .9) t.f += .5;
  for (const k of KS) t[k] = Math.round(cl(t[k] + (g.supp - t[k]) * .05) * 10) / 10;
  if (!home) return evs;
  if (t.grv) {
    evs.push({ m: 1, t: 'fan', me: 1, txt: 'Grève des encouragements : le kop reste muet, banderoles retournées.' });
    if (!--t.grv) { delete t.grv; log(g, 'Les ultras mettent fin à leur grève des encouragements.'); }
  } else if (random() < .25) {
    const txt = t.u >= 70 ? '« Ensemble jusqu’au bout » : immense banderole déployée dans le kop.'
      : t.u < 35 ? `« ${esc(g.club.name)} mérite mieux : président, rends des comptes ! » s’affiche en tribune.`
        : '« Fiers de nos couleurs » : tifo en début de match.';
    evs.push({ m: RI(1, 85), t: 'fan', me: 1, txt });
  }
  if (t.u > 65 && random() < .12) {
    const a = Math.round(8e3 * dm(g) / 1e3) * 1e3;
    g.cash -= a; log(g, `Fumigènes dans le kop : la commission de discipline inflige ${money(a)} d’amende.`);
    evs.push({ m: RI(1, 88), t: 'fan', me: 1, txt: 'Fumigènes dans le kop : la fumée retarde la reprise.' });
  }
  return evs.sort((a, b) => a.m - b.m);
}

/** Le joueur emblématique : le plus capé au club (au moins 40 matchs) */
function embleme(g: GameState): Player | undefined {
  return [...g.sq].filter(p => (p.tm || 0) >= 40).sort((a, b) => (b.tm || 0) - (a.tm || 0))[0];
}

/** La revendication d'un groupe (k : sa nature, m : son coût) */
export function demande(g: GameState, k: GrpK): { d: string; m: number; p?: string } {
  const t = g.grp!, ref = DIV[g.div].ref, cost = (x: number) => Math.round(x * dm(g) / 1e3) * 1e3;
  if (k === 'u') {
    const e = win(g) ? embleme(g) : undefined;
    if (e) return { d: 'garder', m: 0, p: e.id };
    if (!t.deb) return { d: 'debout', m: cost(150e3) };
    if (g.price > ref) return { d: 'prix', m: 0 };
    return { d: 'res', m: 0 };
  }
  if (k === 'f') return g.price > ref * 1.05 ? { d: 'prix', m: 0 } : { d: 'confort', m: cost(60e3) };
  return g.form5.slice(-3).join('') === 'DDD' ? { d: 'res', m: 0 } : { d: 'depl', m: cost(30e3) };
}

/** Une revendication au plus toutes les 10 étapes, du groupe le plus mécontent (sous 45) ; garder l'emblème est vérifié */
export function revendications(g: GameState): void {
  const t = on(g);
  if (!t || g.over || g.modal) return;
  if (t.keep && (!win(g) || t.keep.s !== g.season)) {
    if (!g.sq.some(p => p.id === t.keep!.id)) {
      t.u = cl(t.u - 25); t.grv = 3; rel(g, 'ultra', -10, `${t.keep.n} vendu malgré ta promesse`);
      log(g, `Tu avais promis aux ultras de garder ${t.keep.n}. Il est parti : grève des encouragements pour trois matchs à domicile.`);
    }
    delete t.keep;
  }
  if (!g.cal?.[g.ci!] || g.pending.some(e => e.id === 'grp')) return;
  if (t.dc != null && g.ci! >= t.dc && g.ci! - t.dc < 10) return;
  const k = KS.filter(x => t[x] < 45).sort((a, b) => t[a] - t[b])[0];
  if (!k) return;
  t.dc = g.ci;
  g.pending.push({ id: 'grp', c: { k, ...demande(g, k) } });
}

const TXT: Record<string, (g: GameState, c: Record<string, any>) => string> = {
  garder: (g, c) => `Le mercato est ouvert et les rumeurs vont bon train : ils exigent que ${esc(g.sq.find(p => p.id === c.p)?.n || 'leur joueur fétiche')}, l’âme du club, ne soit pas vendu.`,
  debout: (_, c) => `Ils réclament une tribune debout derrière le but (places sans sièges, ambiance garantie) : ${money(c.m)} de travaux.`,
  prix: g => `Ils trouvent la place à ${g.price} € hors de prix et demandent une baisse de 10 %.`,
  confort: (_, c) => `Ils demandent des sanitaires dignes de ce nom et un espace familles : ${money(c.m)}.`,
  depl: (_, c) => `Ils demandent que le club finance les cars des déplacements : ${money(c.m)} par saison.`,
  res: () => 'Ils veulent des explications sur les résultats et réclament d’être reçus.',
};

export const grpDossier: Dossier = {
  w: () => 0, from: () => 'Tribunes · porte-parole des supporters', t: 'Revendication des supporters',
  x: (g, c) => `${GRP[c.k as GrpK].n} (humeur ${Math.round(g.grp![c.k as GrpK])}/100). ${TXT[c.d](g, c)}`,
  ch: (g, c) => {
    const t = g.grp!, k = c.k as GrpK, out: Choice[] = [];
    const up = (v: number) => { t[k] = cl(t[k] + v); if (k === 'u') rel(g, 'ultra', v / 2, 'Revendication des ultras accordée'); };
    if (c.d === 'garder') out.push({ l: 'Promettre de le garder', h: 'Ultras ▲ · Promesse', f: () => {
      const p = g.sq.find(x => x.id === c.p); up(10); if (p) t.keep = { id: p.id, n: p.n, s: g.season };
      return `Promis : ${p ? esc(p.n) : 'il'} reste. Le kop entonne son nom.`; } });
    else if (c.d === 'prix') out.push({ l: 'Baisser le prix de 10 %', h: 'Humeur ▲ · Billetterie ▼', f: () => {
      g.price = Math.max(5, Math.round(g.price * .9)); up(12); g.supp += 2; return `La place passe à ${g.price} €.`; } });
    else if (c.m) out.push({ l: `Accorder (${money(c.m)})`, h: 'Caisse ▼ · Humeur ▲▲', f: () => {
      g.cash -= c.m; up(15); if (c.d === 'debout') t.deb = 1; g.supp += 2;
      return c.d === 'debout' ? 'La tribune debout est installée : le kop gagne cinq mètres de décibels.' : 'Accordé. Le groupe salue le geste dans un communiqué.'; } });
    out.push({ l: 'Recevoir leurs représentants', h: 'Humeur ▲', f: () => { up(6); return 'Deux heures de discussion franche, café et croissants. Ils repartent écoutés, sinon convaincus.'; } });
    out.push({ l: 'Refuser', h: 'Humeur ▼', f: () => {
      t[k] = cl(t[k] - 8);
      if (k === 'u') { rel(g, 'ultra', -6, 'Revendication refusée'); if (t[k] < 25 && !t.grv) { t.grv = 3; return 'Refus. Les ultras annoncent une grève des encouragements pour trois matchs à domicile.'; } }
      return 'Refus poli. Le communiqué qui suit l’est beaucoup moins.'; } });
    return out;
  },
};

const lbl = (v: number) => v >= 70 ? 'Enthousiastes' : v < 25 ? 'En colère' : v < 45 ? 'Méfiants' : 'Calmes';

/** Panneau « Tribunes » de l'onglet Personnages (rien sans le réglage) ; ne modifie pas la partie */
export function tribunesVue(g: GameState) {
  const t = on(g);
  if (!t) return null;
  return {
    grp: KS.map(k => ({ n: GRP[k].n, d: GRP[k].d, v: Math.round(t[k]), lbl: lbl(t[k]), col: t[k] >= 70 ? 'var(--ok)' : t[k] < 25 ? 'var(--ko)' : 'var(--c1)' })),
    notes: [t.deb ? 'Tribune debout installée.' : '', t.grv ? `Grève des encouragements : encore ${t.grv} match${t.grv > 1 ? 's' : ''} à domicile.` : '',
      t.keep ? `Promesse aux ultras : garder ${t.keep.n}.` : ''].filter(Boolean),
  };
}
