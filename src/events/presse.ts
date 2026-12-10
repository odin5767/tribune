// Conférences de presse (étape 6, réglage g.opt.presse) : avant un gros match (voir grosMatch) et après trois défaites de
// suite, le président répond à deux questions. Chaque question est un dossier « conf » (même écran, même bot que les autres
// dossiers). Le ton choisi joue sur les médias, le vestiaire, l'entraîneur, les supporters et les personnages ; certaines
// réponses sont des promesses (gagner ce match, garder l'entraîneur, recruter), tenues ou trahies plus tard (promesses()).
import type { GameState, Promesse } from '../types.ts';
import type { Choice, Ctx, Dossier } from './dossiers.ts';
import { DIV } from '../data/football.ts';
import { random } from '../util/random.ts';
import { money } from '../economy/finances.ts';
import { dm } from '../economy/stadium.ts';
import { clubName, esc, log, win } from '../world/ourclub.ts';
import { grosMatch } from '../season/consignes.ts';
import { nextOpp } from '../season/matchday.ts';
import { nm, rel } from './npc.ts';

/** Réponse neutre, proposée à chaque question */
const BOIS: Choice = { l: 'Langue de bois', h: '—', f: () => 'Le journaliste soupire et passe à la question suivante.' };

/** Une question : peut-elle être posée, son texte, ses réponses (c : contexte du dossier) */
interface Question { ok: (g: GameState, c: Ctx) => boolean; q: (g: GameState, c: Ctx) => string; ch: (g: GameState, c: Ctx) => Choice[] }

const promettre = (g: GameState, p: Promesse): void => { (g.prom ??= []).push(p); };
const adv = (g: GameState, c: Ctx): string => esc(clubName(g, c.o) || c.o || 'l’adversaire');

export const QUESTIONS: Record<string, Question> = {
  obj: {
    ok: (_, c) => !!c.o,
    q: (g, c) => `« Quel est votre objectif face à ${adv(g, c)} ? »`,
    ch: (g, c) => [
      { l: '« On va gagner, je m’y engage. »', h: 'Moral ▲ · Promesse : la victoire', f: () => {
        g.morale += 1; promettre(g, { k: 'win', ci: c.ci, o: c.o, s: g.season });
        return 'La phrase fait la une. Il ne reste plus qu’à gagner.'; } },
      { l: '« Un match à la fois. »', h: 'Médias ▼', f: () => { g.media -= 1; return '« Prudent », note la presse. « Frileux », traduit le kop.'; } },
      BOIS],
  },
  derby: {
    ok: (g, c) => c.r === 'derby' && !!g.rival,
    q: (g, c) => `« Un mot pour ${adv(g, c)}, avant le derby ? »`,
    ch: (g, c) => [
      { l: 'Provoquer le voisin', h: 'Supporters ▲ · Président rival ▼ · Promesse : la victoire', f: () => {
        g.supp += 4; g.morale += 1; rel(g, 'rival', -8, 'Provocation avant le derby');
        if (!g.prom?.some(p => p.k === 'win' && p.ci === c.ci)) promettre(g, { k: 'win', ci: c.ci, o: c.o, s: g.season });
        return 'Le kop adore. En face, on a découpé l’article pour le vestiaire.'; } },
      { l: 'Saluer l’adversaire', h: 'Médias ▲ · Président rival ▲', f: () => { g.media += 2; rel(g, 'rival', 4, 'Respect avant le derby'); return 'Classe. Un peu tiède pour les ultras.'; } },
      BOIS],
  },
  crise: {
    ok: (_, c) => c.r === 'crise',
    q: () => '« Trois défaites de suite : que se passe-t-il ? »',
    ch: g => [
      { l: '« J’assume, c’est ma responsabilité. »', h: 'Actionnaires ▲ · Supporters ▲', f: () => { g.actio += 2; g.supp += 2; g.media += 1; return 'Un président qui assume : la salle de presse est presque émue.'; } },
      { l: '« L’arbitrage nous vole. »', h: 'Pari : commission de discipline', f: () => {
        if (random() < .5) { g.supp += 3; g.media += 1; return 'Le kop applaudit. La ligue fait semblant de ne pas avoir entendu.'; }
        const a = Math.round(15e3 * dm(g) / 1e3) * 1e3;
        g.cash -= a; g.media -= 3; rel(g, 'journ', -2);
        return `Convocation devant la commission de discipline : ${money(a)} d’amende.`; } },
      { l: '« Les joueurs doivent se regarder dans une glace. »', h: 'Moral ▼ · Actionnaires ▲', f: () => { g.morale -= 2; g.actio += 1; return 'Le vestiaire a lu l’article. Ambiance glaciale à l’entraînement.'; } }],
  },
  coach: {
    ok: g => g.coach.conf < 45,
    q: g => `« ${esc(g.coach.n)} est-il menacé ? »`,
    ch: (g, c) => [
      { l: '« Il a toute ma confiance. »', h: 'Entraîneur ▲ · Promesse : le garder', f: () => {
        g.coach.conf += 10; promettre(g, { k: 'coach', ci: c.ci + 12, n: g.coach.n, s: g.season });
        return 'Le fameux soutien présidentiel. Tout le monde sait ce que ça vaut… sauf toi, peut-être.'; } },
      { l: '« Il doit des résultats. »', h: 'Entraîneur ▼ · Actionnaires ▲', f: () => { g.coach.conf -= 8; g.actio += 3; return `${g.coach.n} a appris la nouvelle par la radio.`; } },
      BOIS],
  },
  merc: {
    ok: g => win(g),
    q: () => '« Le mercato est ouvert : allez-vous recruter ? »',
    ch: (g, c) => [
      { l: '« Un renfort va arriver. »', h: 'Supporters ▲ · Promesse : recruter', f: () => {
        g.supp += 3; promettre(g, { k: 'renf', ci: c.ci, ids: g.sq.map(p => p.id), s: g.season });
        return 'Les forums s’enflamment : chacun a déjà son nom.'; } },
      { l: '« Pas question de flamber. »', h: 'Actionnaires ▲ · Supporters ▼', f: () => { g.actio += 3; g.supp -= 2; return 'Les actionnaires apprécient. Le kop, beaucoup moins.'; } },
      BOIS],
  },
  prix: {
    ok: g => g.price > DIV[g.div].ref * 1.15,
    q: g => `« ${g.price} € la place : n’est-ce pas trop cher ? »`,
    ch: g => [
      { l: 'Assumer le prix', h: 'Actionnaires ▲ · Supporters ▼', f: () => { g.actio += 2; g.supp -= 3; rel(g, 'ultra', -4, 'Prix des places assumé devant la presse'); return '« Le spectacle a un prix. » Les ultras préparent une banderole.'; } },
      { l: 'Annoncer une baisse de 10 %', h: 'Supporters ▲ · Billetterie ▼', f: () => {
        g.price = Math.max(5, Math.round(g.price * .9)); g.supp += 4; rel(g, 'ultra', 3, 'Baisse du prix des places');
        return `Le billet passe à ${g.price} €. Applaudissements en tribune de presse (si, si).`; } },
      BOIS],
  },
  vest: {
    ok: () => true,
    q: () => '« Comment va le vestiaire ? »',
    ch: g => [
      { l: '« Soudé comme jamais. »', h: 'Moral ▲', f: () => { g.morale += 1; return 'Les joueurs ont aimé. L’entraîneur aussi.'; } },
      { l: '« Certains doivent se réveiller. »', h: 'Moral ▼ · Actionnaires ▲ · Entraîneur ▼', f: () => { g.morale -= 1; g.actio += 1; g.coach.conf -= 3; return 'Recadrage public. Le vestiaire cherche à qui tu pensais.'; } },
      BOIS],
  },
};

/** Le dossier d'une question de conférence (c.q : question, c.i : rang, c.n : nombre de questions) */
export const confDossier: Dossier = {
  w: () => 0, from: g => `Salle de presse · ${nm(g, 'journ')} et ses confrères`, t: 'Conférence de presse',
  x: (g, c) => `${c.r === 'crise' ? 'Conférence de crise.' : `Avant-match (${esc(c.r)}).`} Question ${c.i + 1} sur ${c.n} : ${QUESTIONS[c.q].q(g, c)}`,
  ch: (g, c) => {
    const out = [...QUESTIONS[c.q].ch(g, c)];
    if (c.i === 0 && c.n > 1) out.push({ l: 'Écourter la conférence', h: 'Médias ▼ · Journaliste ▼', f: () => {
      g.pending = g.pending.filter((e, k) => k === 0 || e.id !== 'conf'); g.media -= 3; rel(g, 'journ', -4, 'Conférence de presse écourtée');
      return 'Tu quittes la salle. Les photographes, eux, sont restés.'; } });
    return out;
  },
};

/** Ouvre une conférence (deux questions : celle du contexte, puis une autre tirée parmi celles qui ont un sens) */
function ouvrir(g: GameState, r: string, o: string | null): void {
  const first = r === 'crise' ? 'crise' : r === 'derby' ? 'derby' : 'obj';
  const c0 = { r, o, ci: g.ci! };
  const rest = ['coach', 'merc', 'prix', 'vest'].filter(k => QUESTIONS[k].ok(g, c0));
  const qs = [first, rest[Math.floor(random() * rest.length)]].filter(k => k && QUESTIONS[k].ok(g, c0));
  qs.forEach((q, i) => g.pending.push({ id: 'conf', c: { ...c0, q, i, n: qs.length } }));
}

/**
 * Conférences de presse, après chaque « Continuer » (réglage g.opt.presse) : une avant chaque gros match (une seule par
 * étape du calendrier), une de crise après trois défaites de suite (au plus une toutes les 8 étapes).
 */
export function conferences(g: GameState): void {
  if (!g.opt?.presse || g.over || g.modal || !g.cal?.[g.ci!]) return;
  const r = grosMatch(g);
  if (r) { if (g.pci !== g.ci) { g.pci = g.ci; ouvrir(g, r, nextOpp(g)?.id ?? null); } return; }
  if (g.form5.slice(-3).join('') === 'DDD' && (g.pcw == null || g.ci! < g.pcw || g.ci! - g.pcw >= 8)) { g.pcw = g.ci; ouvrir(g, 'crise', null); }
}

/**
 * Promesses faites devant la presse. ci0 : étape qui vient d'être jouée (son match, s'il est à nous, est g.last).
 * Victoire promise : tenue, supporters et médias ravis ; défaite, la presse s'en souvient. Entraîneur promis : le renvoyer
 * avant l'échéance coûte la confiance des actionnaires et des médias. Renfort promis : vérifié à la fermeture du mercato.
 */
export function promesses(g: GameState, ci0: number | null): void {
  if (!g.prom?.length) return;
  const keep: Promesse[] = [];
  for (const p of g.prom) {
    if (p.s !== g.season && p.k !== 'renf') continue;
    if (p.k === 'win') {
      if (ci0 === p.ci && g.last) {
        const o = esc(clubName(g, p.o!) || p.o || 'l’adversaire');
        if (g.last.k === 'V') { g.supp += 4; g.media += 3; log(g, `Promesse tenue : victoire contre ${o}, comme annoncé en conférence de presse.`); }
        else if (g.last.k === 'D') { g.supp -= 5; g.media -= 4; g.actio -= 2; rel(g, 'journ', -3, `Victoire promise contre ${o}, défaite`); log(g, `Promesse non tenue : tu avais promis la victoire contre ${o}. La presse ressort tes phrases.`); }
        else { g.supp -= 1; log(g, `Match nul contre ${o} : la victoire promise attendra.`); }
        continue;
      }
      if (ci0 != null && ci0 >= p.ci) continue;
    } else if (p.k === 'coach') {
      if (g.coach.n !== p.n) { g.actio -= 5; g.media -= 6; rel(g, 'journ', -5, `Soutien promis à ${p.n}, puis limogé`); log(g, `Tu avais assuré ${p.n} de ta confiance devant la presse. Personne n’a oublié.`); continue; }
      if (g.ci! >= p.ci) continue;
    } else if (p.k === 'renf') {
      if (p.s === g.season && win(g)) { keep.push(p); continue; }
      const ids = new Set(p.ids);
      if (g.sq.some(x => !ids.has(x.id) && !x.aca)) { g.supp += 2; log(g, 'Promesse tenue : le renfort annoncé en conférence de presse est arrivé.'); }
      else { g.supp -= 6; rel(g, 'ultra', -5, 'Renfort promis, jamais arrivé'); log(g, 'Promesse non tenue : le renfort annoncé en conférence de presse n’est jamais arrivé.'); }
      continue;
    }
    keep.push(p);
  }
  if (keep.length) g.prom = keep; else delete g.prom;
}
