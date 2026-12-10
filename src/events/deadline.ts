// Dernier jour du mercato (réglage g.opt.dl) : la veille de la fermeture, trois coups de téléphone heure par heure (dossiers
// « dl ») : un club aux abois qui brade un bon joueur, une offre folle de dernière minute pour l'un des nôtres, un joueur qui
// force son départ. Chaque appel se décide sur le moment : à minuit, c'est fini.
import type { GameState, Player } from '../types.ts';
import type { Choice, Dossier } from './dossiers.ts';
import { DIV, LVL, POS } from '../data/football.ts';
import { cl, R, random, shuffle } from '../util/random.ts';
import { money } from '../economy/finances.ts';
import { val } from '../world/players.ts';
import { clubName, esc, log, own, setForm, setRec, win, xiIds } from '../world/ourclub.ts';
import { buyerFor, demand, removeP, transferOut } from '../world/transfers.ts';

/** Le mercato est ouvert à cette date (comme win) */
const ouvert = (t: number): boolean => { const d = new Date(t), m = d.getMonth(), day = d.getDate(); return m === 7 || (m === 8 && day <= 1) || m === 0 || (m === 1 && day <= 2); };

/** La prochaine étape est la dernière du mercato (celle d'après est hors mercato) */
export const dernierJour = (g: GameState): boolean => !!g.cal?.[g.ci!] && !!g.cal[g.ci! + 1] && win(g) && !ouvert(g.cal[g.ci! + 1].d as number);

const HEURES = ['11 h 05', '17 h 40', '23 h 52'];
const S = (g: GameState, id: string) => g.sq.find(p => p.id === id);
const r4 = (x: number) => Math.round(x / 1e4) * 1e4;

/** Un club aux abois brade un joueur qui renforcerait notre onze (pas d'achat sous interdiction de la DNCG) */
function brade(g: GameState): Record<string, unknown> | null {
  if (g.dncg?.ban || g.sq.length >= 28) return null;
  const lvl = LVL[g.div], c = [] as { cid: string; p: Player }[];
  for (const cl0 of Object.values(g.clubs)) if (cl0.div >= g.div - 1 && cl0.div <= g.div + 1)
    cl0.sq.forEach(p => { if (!p.lo && p.age >= 20 && p.age <= 30 && p.r >= lvl + 1 && p.r <= lvl + 8) c.push({ cid: cl0.id, p }); });
  if (!c.length) return null;
  const x = c[Math.floor(random() * c.length)], px = r4(val(x.p) * R(.5, .7)), w = demand(g, x.p, x.cid);
  if (g.cash < px + w * .3) return null;
  return { k: 'brade', cid: x.cid, id: x.p.id, px, w };
}

/** Une offre folle pour l'un de nos cinq meilleurs */
function offre(g: GameState): Record<string, unknown> | null {
  const top = [...g.sq].filter(p => !p.lo && p.age <= 32).sort((a, b) => b.r - a.r).slice(0, 5);
  if (!top.length) return null;
  const p = top[Math.floor(random() * top.length)], b = buyerFor(g, p, g.div);
  return b ? { k: 'offre', id: p.id, b: b.id, px: r4(val(p) * R(1.3, 1.7)) } : null;
}

/** Un joueur mécontent (moral sous 50, parmi nos 12 meilleurs) force son départ */
function depart(g: GameState): Record<string, unknown> | null {
  const p = [...g.sq].filter(x => !x.lo && x.mor! < 50).sort((a, b) => b.r - a.r).slice(0, 12).sort((a, b) => a.mor! - b.mor!)[0];
  const b = p && buyerFor(g, p, Math.max(0, g.div - 1));
  return p && b ? { k: 'depart', id: p.id, b: b.id, px: r4(val(p) * .85) } : null;
}

/** La veille de la fermeture (réglage g.opt.dl) : jusqu'à trois appels, une fois par mercato */
export function deadline(g: GameState): void {
  if (!g.opt?.dl || g.over || g.modal || g.dlc === g.ci || !dernierJour(g)) return;
  g.dlc = g.ci;
  const evs = shuffle([brade, offre, depart]).map(f => f(g)).filter(Boolean) as Record<string, unknown>[];
  evs.forEach((c, i) => g.pending.push({ id: 'dl', c: { ...c, h: HEURES[i] } }));
  if (evs.length) log(g, 'Dernier jour du mercato : le téléphone n’arrête pas de sonner.');
}

const tag = (p: Player) => `${esc(p.n)} (${POS[p.pos].toLowerCase()}, ${p.age} ans, note ${p.r})`;

export const dlDossier: Dossier = {
  w: () => 0, from: () => 'Directeur sportif · dernier jour du mercato', t: 'Dernier jour du mercato',
  x: (g, c) => {
    const h = `<b>${c.h}</b> · `;
    if (c.k === 'brade') {
      const p = g.clubs[c.cid]?.sq.find(x => x.id === c.id);
      if (!p) return `${h}Le joueur a signé ailleurs.`;
      return `${h}${esc(clubName(g, c.cid))} (${DIV[g.clubs[c.cid].div].n}) doit vendre avant minuit : ${tag(p)} pour ${money(c.px)} (valeur ${money(val(p))}), salaire demandé ${money(c.w)} par saison.`;
    }
    const p = S(g, c.id);
    if (!p) return `${h}Le joueur n’est plus au club.`;
    if (c.k === 'offre') return `${h}Coup de fil de ${esc(clubName(g, c.b))} : ${money(c.px)} pour ${tag(p)}, à prendre ou à laisser avant minuit (valeur ${money(val(p))}).`;
    return `${h}L’agent de ${tag(p)} appelle : son joueur veut partir, ${esc(clubName(g, c.b))} est prêt à payer ${money(c.px)}.`;
  },
  ch: (g, c) => {
    const no: Choice[] = [{ l: 'Fermer le dossier', h: '—', f: () => 'Trop tard.' }];
    if (c.k === 'brade') {
      const club = g.clubs[c.cid], p = club?.sq.find(x => x.id === c.id);
      if (!p) return no;
      return [
        { l: `Signer (${money(c.px)}, ${money(c.w)}/saison)`, h: 'Caisse ▼ · Effectif ▲', f: () => {
          const agent = Math.round(c.px * .08);
          removeP(g, c.cid, p); club.bud += c.px; g.cash -= c.px + agent;
          if (g.sea) g.sea.tin += c.px;
          setRec(g, 'tin', c.px, `${p.n} pour ${money(c.px)} (${g.year}-${g.year + 1})`);
          p.w = c.w; p.ct = 2; p.from = club.n; delete p.k;
          own(g, p); g.sq.push(p); g.supp = cl(g.supp + 2); setForm(g);
          log(g, `Dernier jour du mercato : ${p.n} arrive de ${club.n} pour ${money(c.px)}.`);
          return `Contrat signé à ${c.h === HEURES[2] ? '23 h 58' : 'l’arraché'}. Le kop découvre son nouveau joueur sur les réseaux.`; } },
        { l: 'Laisser passer', h: '—', f: () => `${p.n} signera ailleurs.` }];
    }
    const p = S(g, c.id);
    if (!p) return no;
    const sell = (fee: number) => {
      const tit = xiIds(g).has(p.id);
      transferOut(g, p, fee, g.clubs[c.b] || null); if (tit) { g.supp -= 4; g.coach.conf -= 5; } setForm(g);
    };
    if (c.k === 'offre') return [
      { l: `Accepter (${money(c.px)})`, h: 'Caisse ▲▲ · Pas le temps de le remplacer', f: () => { sell(c.px); return `${p.n} part à ${clubName(g, c.b)}. Le mercato ferme dans quelques heures : il faudra faire sans lui.`; } },
      { l: 'Refuser', h: 'Moral du joueur ▲', f: () => { p.mor = cl(p.mor! + 5); return `« Pas à vendre. » ${p.n} apprécie.`; } }];
    return [
      { l: `Le laisser partir (${money(c.px)})`, h: 'Caisse ▲ · Vestiaire apaisé', f: () => { sell(c.px); g.morale += 1; return `${p.n} part à ${clubName(g, c.b)}.`; } },
      { l: 'Augmenter son salaire de 25 %', h: 'Salaires ▲ · Moral du joueur ▲▲', f: () => { p.w = Math.round(p.w * 1.25 / 1e3) * 1e3; p.mor = cl(p.mor! + 20); return `${p.n} reste, mieux payé. Les autres ont pris note.`; } },
      { l: 'Le retenir', h: 'Moral du joueur ▼▼ · Vestiaire ▼', f: () => { p.mor = cl(p.mor! - 15); g.morale -= 1; return `${p.n} reste, contre son gré. Ambiance pesante.`; } }];
  },
};
