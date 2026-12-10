// Dossiers du président : 38 situations (ultras, maire, agents, presse, sponsors, vestiaire…), chacune avec
// son poids (probabilité d'apparaître selon la situation), son texte et ses choix.
// Portage fidèle de events.js (E, genEvents, choose, renewTerms) et ui.js (clampAll, act), même ordre de tirages au hasard.
// Les négociations ouvertes par un choix passent par onNeg (elles ne sont pas encore portées).
import type { GameState, Player } from '../types.ts';
import { DIV, EUC, LVL, PO, POS } from '../data/football.ts';
import { EXT, SEAT } from '../data/economy.ts';
import { cl, pick, R, random, uid } from '../util/random.ts';
import { money } from '../economy/finances.ts';
import { dm, lv, sq2 } from '../economy/stadium.ts';
import { spTotal } from '../economy/sponsors.ts';
import { val, wageOf } from '../world/players.ts';
import { buyerFor, demand, findP, transferOut, type Bid } from '../world/transfers.ts';
import { clubName, esc, kidRange, log, S, setForm, signKid, top, win, worstStarter, xi, xiIds } from '../world/ourclub.ts';
import { genCoach, fire } from '../world/coach.ts';
import { injure, nextOpp } from '../season/matchday.ts';
import { memTxt, nm, rel } from './npc.ts';
import { confDossier } from './presse.ts';
import { agDossier } from './assemblee.ts';
import { grpDossier } from './supporters.ts';
import { dlDossier } from './deadline.ts';
import { verifierSucces } from './succes.ts';

/** Un choix : libellé, effets annoncés, conséquence (renvoie le texte du dénouement) */
export interface Choice { l: string; h: string; f: (c?: Ctx) => string | void }
/** Contexte tiré à la création du dossier (joueur visé, montant de l'offre…) */
export type Ctx = Record<string, any>;
export interface Dossier {
  /** Poids : 0 = impossible dans cette situation */
  w: (g: GameState) => number;
  /** Expéditeur */
  from: (g: GameState) => string;
  /** Titre */
  t: string;
  mk?: (g: GameState) => Ctx;
  /** Texte */
  x: (g: GameState, c: Ctx) => string;
  ch: (g: GameState, c: Ctx) => Choice[];
}

/** Ouverture d'une négociation (club cid, joueur id, remise disc) : branchée par l'interface */
export type StartNeg = (cid: string, id: string, disc?: number) => void;
let startNeg: StartNeg = () => {};
/** Branche l'ouverture des négociations (l'original ouvre l'écran de négociation) */
export function onNeg(f: StartNeg): void { startNeg = f; }

/** Dossier devenu sans objet (le joueur est parti…) */
/** Dossiers ajoutés après le portage (absents de l'original) : les tests d'équivalence (events, bridge) les mettent de côté */
export const NOUVEAUX_DOSSIERS = ['offreIA', 'conf', 'ag', 'grp', 'dl'];
export const gone: Choice[] = [{ l: 'Classer le dossier', h: '', f: () => 'Dossier sans objet.' }];

const fixed = (s: string) => () => s;

export const E: Record<string, Dossier> = {
  ultras: {
    w: g => g.price > DIV[g.div].ref * 1.1 ? 3 : .5, from: g => `${nm(g, 'ultra')}, leader des ultras`, t: 'Les ultras grondent',
    x: g => `${esc(nm(g, 'ultra'))} et « Les Irréductibles » jugent le billet à ${g.price} € « indécent ». Ils préparent une banderole. Une très grande banderole.`,
    ch: g => [
      { l: 'Baisser le prix de 3 €', h: 'Supporters ▲ · Recettes ▼', f: () => { rel(g, 'ultra', 12, 'Tu as baissé le prix des billets'); g.price = Math.max(5, g.price - 3); g.supp += 8; return 'Le kop applaudit. Ton trésorier, beaucoup moins.'; } },
      { l: 'Tenir bon', h: 'Actionnaires ▲ · Supporters ▼▼', f: () => { rel(g, 'ultra', -15, 'Tu as refusé de baisser les prix'); rel(g, 'actio', 5); g.actio += 4; g.supp -= 9; g.media -= 2; return 'La banderole « Président = tiroir-caisse » fait la une.'; } },
      { l: 'Les recevoir autour d’un café', h: 'Pari', f: () => random() < .6 ? (g.supp += 5, g.media += 3, 'Le café était bon. Trêve signée.') : (g.supp -= 4, g.media -= 4, 'La réunion a dérapé sur la couleur du maillot de 1987.') }],
  },
  rumeur: {
    w: () => 1, from: g => `${nm(g, 'journ')}, L’Écho Sportif`, t: 'Rumeur de vestiaire',
    x: g => `Un journaliste affirme que le vestiaire ne parle plus à ${esc(g.coach.n)}. Il attend ta réaction avant 18 h.`,
    ch: g => [
      { l: 'Démentir sobrement', h: 'Médias ▲', f: () => { rel(g, 'journ', 3); g.media += 2; return 'L’affaire retombe comme un soufflé.'; } },
      { l: 'Charger la presse', h: 'Supporters ▲ · Médias ▼▼', f: () => { rel(g, 'journ', -18, 'Tu as traité son journal de torchon'); rel(g, 'ultra', 5); g.media -= 7; g.supp += 5; return '« Torchon ! » Le kop adore. Les journalistes, beaucoup moins.'; } },
      { l: 'Confirmer à demi-mot', h: 'Médias ▲ · Coach ▼▼', f: () => { g.coach.conf -= 15; g.media += 4; return 'Le coach a appris la nouvelle… par la radio.'; } }],
  },
  neveu: {
    w: () => .7, from: fixed('Conseil d’administration'), t: 'Le neveu de l’actionnaire',
    x: g => `${esc(nm(g, 'actio'))}, actionnaire principal, aimerait que son neveu Kévin devienne directeur sportif. Kévin « a beaucoup joué à des jeux de foot ».${memTxt(g, 'actio')}`,
    ch: g => [
      { l: 'Nommer Kévin', h: 'Actionnaires ▲ · Vestiaire ▼ · Coach ▼', f: () => { rel(g, 'actio', 15, 'Tu as nommé son neveu'); g.actio += 9; g.morale -= 1.5; g.coach.conf -= 10; return 'Kévin propose déjà de jouer en 3-3-4.'; } },
      { l: 'Refuser poliment', h: 'Actionnaires ▼', f: () => { rel(g, 'actio', -15, 'Tu as refusé de nommer son neveu'); g.actio -= 8; return 'L’actionnaire ne te dit plus bonjour à la machine à café.'; } },
      { l: 'Lui créer un poste de « chargé de vision »', h: `Caisse −${money(60e3 * dm(g))} · Actionnaires ▲`, f: () => { g.cash -= 60e3 * dm(g); g.actio += 4; return 'Kévin a un bureau, une plante verte et aucune mission. Tout le monde est content.'; } }],
  },
  maire: {
    // dans l'original, from: 'Mairie' écrase le getter nm('maire') déclaré juste avant
    from: fixed('Mairie'), w: g => g.cap < 30000 && g.inf && !g.inf.own && !g.proj.some(p => p.k === 'ext') && g.proj.length < 2 ? .8 : 0, t: 'Le maire veut sa tribune',
    mk: g => ({ st: Object.entries(g.inf!.st).sort((a, b) => a[1].cap - b[1].cap)[0][0], seats: EXT * 2 }),
    x: (g, c) => `La mairie, propriétaire du stade, propose de financer la moitié de l’agrandissement de la ${g.inf!.st[c.st].n.toLowerCase()} (+${(c.seats).toLocaleString('fr-FR')} places). En échange, le maire veut lui donner… son propre nom.${memTxt(g, 'maire')}`,
    ch: (g, c) => [
      { l: `Accepter (${money(c.seats * SEAT / 2)} à ta charge)`, h: 'Stade ▲ · Caisse ▼ · Médias ▼', f: () => { g.cash -= c.seats * SEAT / 2; rel(g, 'maire', 15, 'Tu as accepté sa tribune'); g.proj.push({ k: 'ext', st: c.st, seats: c.seats, w: 26, tot: 26 }); g.media -= 4; g.actio += 2; return 'Les travaux de la « Tribune Monsieur le Maire » commencent.'; } },
      { l: 'Refuser', h: 'Médias ▲ · Maire ▼', f: () => { g.media += 2; rel(g, 'maire', -15, 'Tu as refusé sa tribune'); return 'Le maire promet de « s’en souvenir ». Rassurant.'; } }],
  },
  offre: {
    // (remplacé par les offres des clubs IA, « offreIA », quand le réglage g.opt.offres est actif)
    w: g => g.opt?.offres ? 0 : g.sq.length > 18 ? (win(g) ? 4 : .6) : 0, from: fixed('Agent de joueur'), t: 'Offre pour un titulaire',
    mk: g => { const p = pick(top(g, 3)), b = buyerFor(g, p, g.div); return { id: p.id, o: Math.round(val(p) * R(1.05, 1.5) / 1e4) * 1e4, b: b ? b.id : null, cl: b ? b.n : pick(EUC) }; },
    x: (g, c) => { const p = S(g, c.id); return p ? `${esc(c.cl)}${c.b ? ` (${DIV[g.clubs[c.b] ? g.clubs[c.b].div : 0].n})` : ' (étranger)'} propose ${money(c.o)} pour ${esc(p.n)} (${POS[p.pos].toLowerCase()}, ${p.age} ans, note ${p.r}). Valeur estimée : ${money(val(p))}. Paiement : 50 % maintenant, 50 % la saison prochaine.` : 'Le joueur n’est plus au club.'; },
    ch: (g, c) => !S(g, c.id) ? gone : [
      { l: 'Accepter l’offre', h: 'Caisse ▲▲ · Supporters ▼ · Coach ▼', f: () => { const p = S(g, c.id)!; transferOut(g, p, c.o, g.clubs[c.b]); g.supp -= 8; g.coach.conf -= 8; setForm(g); return `${p.n} part. Le chèque est encadré dans ton bureau.`; } },
      { l: 'Refuser', h: 'Pari', f: () => { const p = S(g, c.id)!; if (random() < .65) { g.morale += 1; return 'Il reste. Le kop scande son nom.'; } p.mor = cl(p.mor! - 25); return 'Il voulait partir. Son moral s’effondre.'; } },
      { l: 'Faire monter les enchères', h: 'Pari risqué', f: () => { if (random() < .45) { const p = S(g, c.id)!; transferOut(g, p, Math.round(c.o * 1.3 / 1e4) * 1e4, g.clubs[c.b]); g.supp -= 8; g.coach.conf -= 8; setForm(g); return `Ils ont craqué : ${money(c.o * 1.3)} !`; } S(g, c.id)!.mor! -= 10; return 'Ils se sont retirés. Le joueur fait la tête.'; } }],
  },
  // Offre d'un club IA (aiBids, transfers.ts), jamais tirée au sort : une ou deux offres (surenchère), demander plus (le club a
  // un prix maximum caché : il accepte, fait une dernière offre ou se retire), refuser (le joueur fait la tête si le club est plus grand)
  offreIA: {
    w: () => 0, from: fixed('Directeur sportif'), t: 'Offre de transfert',
    x: (g, c) => {
      const p = S(g, c.id);
      if (!p) return 'Le joueur n’est plus au club.';
      const of = c.offers as Bid[], dv = (b: string) => g.clubs[b] ? g.clubs[b].div : g.div;
      const l = of.map((o, i) => `${i ? ' Surenchère : ' : ''}<b>${esc(clubName(g, o.b))}</b> (${DIV[dv(o.b)].n}) ${i ? 'monte à' : 'propose'} ${money(o.o)}${i ? '.' : ` pour ${esc(p.n)} (${POS[p.pos].toLowerCase()}, ${p.age} ans, note ${p.r}).`}`).join('');
      const big = Math.max(...of.map(o => dv(o.b))) > g.div;
      return `${l} Valeur estimée : ${money(val(p))}.${c.tour ? ' C’est leur dernière offre.' : ''}${big ? ` ${esc(p.n)} rêve de jouer plus haut.` : ''}`;
    },
    ch: (g, c) => {
      const p = S(g, c.id);
      if (!p) return gone;
      const of = c.offers as Bid[], dv = (b: string) => g.clubs[b] ? g.clubs[b].div : g.div, big = Math.max(...of.map(o => dv(o.b))) > g.div;
      const sell = (o: Bid, fee: number, pct?: number) => {
        const tit = xiIds(g).has(p.id);
        transferOut(g, p, fee, g.clubs[o.b] || null, pct); g.supp -= tit ? 5 : 2; if (tit) g.coach.conf -= 5; setForm(g);
      };
      const out: Choice[] = of.map(o => ({ l: `Vendre à ${clubName(g, o.b)} (${money(o.o)})`, h: 'Caisse ▲▲ · Supporters ▼', f: () => { sell(o, o.o); return `${p.n} part à ${clubName(g, o.b)}.`; } }));
      {
        // vendre un peu moins cher contre 20 % de la future revente
        const o = of.reduce((a, b) => (b.o > a.o ? b : a)), px = Math.round(o.o * .9 / 1e4) * 1e4;
        if (g.clubs[o.b]) out.push({ l: `Vendre à ${clubName(g, o.b)} avec intéressement (${money(px)} et 20 % à la revente)`, h: 'Caisse ▲ · Pari sur l’avenir', f: () => { sell(o, px, .2); return `${p.n} part à ${clubName(g, o.b)} ; tu toucheras 20 % de son prochain transfert.`; } });
      }
      if (!c.tour) out.push({ l: 'Demander plus (+20 %)', h: 'Ils ont un prix maximum', f: () => {
        const o = of.reduce((a, b) => (b.o > a.o ? b : a)), ask = Math.round(o.o * 1.2 / 1e4) * 1e4, n = clubName(g, o.b);
        if (ask <= o.max) { sell(o, ask); return `${n} accepte : ${p.n} part pour ${money(ask)}.`; }
        if (o.max > o.o) { g.pending.push({ id: 'offreIA', c: { id: p.id, offers: [{ ...o, o: o.max }], tour: 1 } }); return `${n} ne monte pas jusque-là, mais promet une dernière offre.`; }
        if (big) p.mor = cl(p.mor! - 10);
        return `${n} se retire.${big ? ` ${p.n} est déçu.` : ''}`;
      } });
      out.push({ l: 'Refuser', h: big ? 'Moral du joueur ▼' : '—', f: () => {
        if (big) { p.mor = cl(p.mor! - 15); return `${p.n} rêvait de jouer plus haut. Il fait la tête.`; }
        return `${p.n} n’est pas à vendre.`;
      } });
      return out;
    },
  },
  renfort: {
    w: g => win(g) && g.market && g.market.length ? 3 : 0, from: fixed('Bureau du coach'), t: 'Le coach veut un renfort',
    mk: g => {
      const pos = PO.slice(1).sort((a, b) => worstStarter(g, a) - worstStarter(g, b))[0];
      const c = g.market!.map(m => ({ m, p: findP(g, m.cid, m.id) })).filter(x => x.p && x.p.pos === pos).sort((a, b) => b.p!.r - a.p!.r)[0]
        || g.market!.map(m => ({ m, p: findP(g, m.cid, m.id) })).filter(x => x.p)[0];
      return c ? { cid: c.m.cid, id: c.p!.id, pos } : { pos };
    },
    x: (g, c) => { const p = c.id ? findP(g, c.cid, c.id) : null; return p ? `${esc(g.coach.n)} : « Président, il me faut un ${POS[p.pos].toLowerCase()}. » Il a ciblé ${esc(p.n)} (${esc(c.cid === 'ABR' ? p.club : clubName(g, c.cid))}), ${p.age} ans, note ${p.r}, valeur ${money(val(p))}.` : `${esc(g.coach.n)} réclame du renfort, mais le marché est vide.`; },
    ch: (g, c) => {
      const p = c.id ? findP(g, c.cid, c.id) : null;
      return !p ? gone : [
        { l: 'Ouvrir les négociations', h: 'Coach ▲', f: () => { g.coach.conf += 5; startNeg(c.cid, c.id); return 'Tu décroches ton téléphone.'; } },
        { l: 'Refuser', h: 'Coach ▼', f: () => { g.coach.conf -= 8 + g.coach.ego / 8; return 'Il a claqué la porte. Doucement, mais claqué.'; } }];
    },
  },
  contrat: {
    w: g => g.week >= 4 && g.week <= 30 && top(g, 11).some(p => p.ct === 1) ? 2 : 0, from: fixed('Agent de joueur'), t: 'Contrat qui expire',
    mk: g => ({ id: pick(top(g, 11).filter(p => p.ct === 1)).id }),
    x: (g, c) => { const p = S(g, c.id); return p ? `${esc(p.n)} (note ${p.r}) arrive en fin de contrat. Sans prolongation, il partira libre cet été. Son agent réclame environ ${money(demand(g, p, 'ME'))}/saison.` : 'Le joueur n’est plus au club.'; },
    ch: (g, c) => !S(g, c.id) ? gone : [
      { l: 'Négocier une prolongation', h: 'Négociation', f: () => { startNeg('ME', c.id); return 'Rendez-vous pris avec l’agent.'; } },
      { l: 'Le vendre maintenant', h: `Caisse +${money(val(S(g, c.id)!) * .8)}`, f: () => { const p = S(g, c.id)!; transferOut(g, p, Math.round(val(p) * .8 / 1e4) * 1e4, buyerFor(g, p, 0)); g.supp -= 4; setForm(g); return 'Mieux vaut 80 % de sa valeur que rien du tout.'; } },
      { l: 'Le laisser filer', h: '—', f: () => 'Il finira la saison. Avec quelle motivation ? Mystère.' }],
  },
  banc: {
    w: g => { const ids = xiIds(g); return g.sq.some(p => !ids.has(p.id) && !p.loan && p.age >= 21 && !p.inj && p.mor! < 45) ? 1.5 : 0; }, from: fixed('Vestiaire'), t: 'Un remplaçant fulmine',
    mk: g => { const ids = xiIds(g); return { id: [...g.sq].filter(p => !ids.has(p.id) && !p.loan && p.age >= 21 && !p.inj).sort((a, b) => a.mor! - b.mor!)[0].id }; },
    x: (g, c) => { const p = S(g, c.id); return p ? `${esc(p.n)} (note ${p.r}, moral ${Math.round(p.mor!)}) ne joue pas et le fait savoir dans un podcast. Il exige du temps de jeu.` : 'Le joueur n’est plus au club.'; },
    ch: (g, c) => !S(g, c.id) ? gone : [
      { l: 'Demander au coach de le faire jouer', h: 'Coach ▼', f: () => { g.coach.conf -= 6; S(g, c.id)!.mor! += 20; return 'Le coach obéit en grinçant. Le joueur retrouve le sourire.'; } },
      { l: 'Le mettre sur la liste des transferts', h: 'Offres à venir', f: () => { S(g, c.id)!.tl = 1; return 'Il est sur le marché. Les offres devraient arriver.'; } },
      { l: 'Ignorer', h: 'Vestiaire ▼', f: () => { g.morale -= 1; S(g, c.id)!.mor! -= 10; return 'L’ambiance à l’entraînement s’alourdit.'; } }],
  },
  sponsor: {
    w: () => .8, from: fixed('Service commercial'), t: 'Un sponsor… original',
    mk: g => ({ b: pick(['Vroum Cola', 'PariMax', 'Kebab Royal Express', 'CryptoBlé']), a: Math.round(R(200e3, 400e3) * dm(g)) }),
    x: (g, c) => `La marque ${c.b} propose ${money(c.a)} pour s’afficher sur la manche du maillot.`,
    ch: (g, c) => [
      { l: 'Signer', h: 'Caisse ▲ · Médias ▼', f: () => { g.cash += c.a; g.media -= 6; g.supp -= 2; return `Les joueurs portent désormais ${c.b} sur le bras. Certains l’assument.`; } },
      { l: 'Décliner', h: 'Médias ▲', f: () => { g.media += 3; return 'La presse salue « un président qui a des principes ».'; } }],
  },
  gel: {
    w: g => g.week >= 13 && g.week <= 24 && lv(g, 'pel') < 2 ? 1.2 : 0, from: fixed('Intendant'), t: 'Pelouse gelée',
    x: g => `La pelouse a gelé. L’intendant propose une bâche chauffante à ${money(60e3 * dm(g))}.`,
    ch: g => [
      { l: 'Payer la bâche', h: 'Caisse ▼', f: () => { g.cash -= 60e3 * dm(g); return 'Pelouse impeccable. L’intendant est ému.'; } },
      { l: 'Jouer quand même', h: 'Pari', f: () => { if (random() < .5) { const l = xi(g).filter(x => x.p); injure(g, pick(l).p, 1, 3); injure(g, pick(l).p, 1, 3); return 'Des joueurs ont fini à l’infirmerie.'; } return 'Ça a tenu. Miracle.'; } }],
  },
  augm: {
    w: g => g.sq.length ? .8 : 0, from: fixed('Agent de joueur'), t: 'Demande d’augmentation',
    mk: g => ({ id: pick(top(g, 11)).id }),
    x: (g, c) => { const p = S(g, c.id); return p ? `${esc(p.n)} veut 40 % d’augmentation « pour sentir l’amour du club ». Salaire actuel : ${money(p.w)}.` : 'Le joueur n’est plus au club.'; },
    ch: (g, c) => !S(g, c.id) ? gone : [
      { l: 'Accepter', h: 'Masse salariale ▲ · Vestiaire ▲', f: () => { S(g, c.id)!.w = Math.round(S(g, c.id)!.w * 1.4); g.morale += 1; return 'Il a posté un cœur sur ses réseaux.'; } },
      { l: 'Prime au but plutôt', h: 'Compromis', f: () => { S(g, c.id)!.w = Math.round(S(g, c.id)!.w * 1.15); return 'Accord trouvé. Il tirera désormais tous les penaltys.'; } },
      { l: 'Refuser', h: 'Pari', f: () => random() < .5 ? (S(g, c.id)!.r -= 2, 'Il joue en traînant les pieds.') : 'Il a râlé… puis marqué dimanche.' }],
  },
  nuit: {
    w: g => g.sq.length ? .7 : 0, from: fixed('Service communication'), t: 'Sortie nocturne',
    mk: g => ({ id: pick(g.sq).id }),
    x: (g, c) => { const p = S(g, c.id); return p ? `${esc(p.n)} a été filmé à 4 h du matin en boîte de nuit, la veille du match.` : 'Le joueur n’est plus au club.'; },
    ch: g => [
      { l: 'Sanctionner publiquement', h: 'Médias ▲ · Vestiaire ▼', f: () => { g.media += 4; g.morale -= 1; g.coach.conf += 2; return 'Amende et excuses filmées. Ton ferme salué.'; } },
      { l: 'Étouffer l’affaire', h: 'Pari', f: () => random() < .5 ? (g.media -= 8, 'La vidéo a fuité. Évidemment.') : 'Personne n’a rien vu. Pour l’instant.' },
      { l: 'En faire une campagne de prévention', h: `Médias ▲ · Caisse −${money(10e3 * dm(g))}`, f: () => { g.media += 5; g.cash -= 10e3 * dm(g); return '« Le sommeil, c’est aussi un sport. » Spot diffusé sur la chaîne locale.'; } }],
  },
  influ: {
    w: () => .6, from: fixed('Agence digitale'), t: 'Un influenceur au stade',
    x: () => 'Un influenceur (2,3 M d’abonnés) veut tourner « 24 h dans la peau d’un président ».',
    ch: g => [
      { l: 'Accepter', h: 'Médias ▲ · Actionnaires ▼', f: () => { g.media += 6; g.actio -= 2; g.supp -= 1; return 'La vidéo cartonne. Tu y apparais en train de manger un sandwich triangle.'; } },
      { l: 'Refuser', h: '—', f: () => 'Il ira chez le club voisin. Tant pis.' }],
  },
  mascotte: {
    w: () => .4, from: fixed('Association des supporters'), t: 'Nouvelle mascotte',
    x: () => 'Les supporters ont voté : la nouvelle mascotte sera un sanglier nommé Gérard.',
    ch: g => [
      { l: 'Valider Gérard (les ultras adorent)', h: `Supporters ▲ · Caisse −${money(20e3 * dm(g))}`, f: () => { g.cash -= 20e3 * dm(g); g.supp += 6; g.media += 2; rel(g, 'ultra', 8, 'Tu as validé Gérard le sanglier'); return 'Gérard fait sa première apparition. Standing ovation.'; } },
      { l: 'Imposer un écureuil', h: 'Supporters ▼', f: () => { g.supp -= 5; g.actio += 1; return 'L’écureuil a été sifflé à son entrée.'; } }],
  },
  crise: {
    w: g => g.form5.slice(-3).join('') === 'DDD' ? 6 : 0, from: fixed('Conseil d’administration'), t: 'Crise de résultats',
    x: g => `Trois défaites d’affilée. Les actionnaires veulent connaître ta position sur ${esc(g.coach.n)}.`,
    ch: g => [
      { l: 'Soutien public au coach', h: 'Coach ▲ · Actionnaires ▼', f: () => { g.coach.conf += 15; g.actio -= 5; return '« Il a toute ma confiance. » La phrase qui précède souvent un limogeage.'; } },
      { l: 'Lui poser un ultimatum', h: 'Actionnaires ▲ · Coach ▼', f: () => { g.coach.conf -= 15; g.actio += 4; g.morale += 1; return 'Deux matchs pour sauver sa tête.'; } },
      { l: 'Le limoger', h: `Indemnités ${money(g.coach.sal * .5)}`, f: () => { g.cands = g.cands || [0, 1, 2].map(() => genCoach(g.div)); fire(g); return 'Il est remercié. Choisis un successeur dans l’onglet Club.'; } }],
  },
  serie: {
    w: g => g.form5.slice(-3).join('') === 'VVV' ? 4 : 0, from: fixed('Vestiaire'), t: 'Série de victoires',
    x: () => 'Trois victoires de suite. Le kop chante ton nom (une première).',
    ch: g => [
      { l: 'Prime de victoire', h: `Vestiaire ▲ · Caisse −${money(80e3 * dm(g))}`, f: () => { g.cash -= 80e3 * dm(g); g.morale += 2; g.coach.conf += 4; return 'Champagne (sans alcool) dans le vestiaire.'; } },
      { l: 'Augmenter les billets de 2 €', h: 'Recettes ▲ · Supporters ▼', f: () => { g.price += 2; g.actio += 3; g.supp -= 3; return 'Il faut battre le fer tant qu’il est chaud.'; } },
      { l: 'Rester humble', h: 'Médias ▲', f: () => { g.media += 3; return '« On prend match après match. » La presse adore les clichés.'; } }],
  },
  dncg: {
    w: g => g.cash < -.2e6 * DIV[g.div].dm ? 6 : 0, from: fixed('DNCG'), t: 'Contrôle financier',
    x: g => `La DNCG s’inquiète de ta trésorerie (${money(g.cash)}). Il faut un plan avant la fin de saison.`,
    ch: g => [
      { l: 'Apport des actionnaires', h: 'Caisse ▲▲ · Actionnaires ▼▼', f: () => { g.cash += .8e6 * dm(g); g.actio -= 12; return 'Ils ont signé. En grinçant des dents.'; } },
      { l: 'Vendre ta meilleure valeur', h: 'Caisse ▲ · Supporters ▼', f: () => { const p = [...g.sq].filter(x => !x.loan).sort((a, b) => val(b) - val(a))[0]; transferOut(g, p, val(p), buyerFor(g, p, 0)); g.supp -= 6; setForm(g); return `${p.n} est vendu.`; } },
      { l: 'Brader deux gros salaires du banc', h: 'Masse salariale ▼ · Effectif ▼', f: () => { const ids = xiIds(g), b = g.sq.filter(p => !ids.has(p.id) && !p.loan).sort((a, b) => b.w - a.w).slice(0, 2); b.forEach(p => transferOut(g, p, Math.round(val(p) * .6 / 1e4) * 1e4, buyerFor(g, p, 0))); g.supp -= 2; return b.length ? `Départs à prix cassé : ${b.map(p => p.n).join(' et ')}.` : 'Personne à brader.'; } }],
  },
  amical: {
    w: () => .5, from: fixed('Agent international'), t: 'Match exhibition',
    mk: g => ({ a: Math.round(150e3 * dm(g)) }),
    x: (g, c) => `Un club étranger propose un match amical de prestige avec un cachet de ${money(c.a)}. En pleine saison.`,
    ch: (g, c) => [
      { l: 'Accepter', h: 'Caisse ▲ · Risque de blessure', f: () => { g.cash += c.a; if (random() < .35) { injure(g, pick(xi(g).filter(x => x.p)).p, 2, 5); return 'Cachet encaissé… et une blessure rapportée en souvenir.'; } return 'Cachet encaissé, personne de blessé.'; } },
      { l: 'Refuser', h: 'Coach ▲', f: () => { g.coach.conf += 3; return 'Le coach t’envoie un pouce levé.'; } }],
  },
  tv: {
    w: () => .6, from: fixed('Diffuseur TV'), t: 'Horaire impossible',
    x: () => 'Le diffuseur veut déplacer ton prochain match à domicile au lundi 13 h.',
    ch: g => [
      { l: 'Accepter', h: `Caisse +${money(100e3 * dm(g))} · Supporters ▼`, f: () => { g.cash += 100e3 * dm(g); g.supp -= 5; return 'Tribunes clairsemées, mais chèque bien rempli.'; } },
      { l: 'Refuser', h: 'Médias ▼ · Supporters ▲', f: () => { g.media -= 2; g.supp += 2; return 'Le diffuseur note ton nom dans un petit carnet.'; } }],
  },
  itw: {
    w: () => .7, from: g => `${nm(g, 'journ')}, L’Écho Sportif`, t: 'Grand entretien',
    x: () => 'Le quotidien régional t’offre un grand entretien exclusif. Quel ton adoptes-tu ?',
    ch: g => [
      { l: 'Annonce ambitieuse', h: 'Supporters ▲', f: () => { rel(g, 'ultra', 5); rel(g, 'journ', 4); g.supp += 4; g.actio += 2; g.media += 1; return '« Dans trois ans, l’Europe. » Ça va être cité. Souvent.'; } },
      { l: 'Tacler la ligue', h: 'Pari', f: () => random() < .5 ? (g.media += 4, 'Ton coup de gueule fait réagir. Plutôt bien.') : (g.media -= 6, 'Convocation devant la commission de discipline.') },
      { l: 'Langue de bois', h: '—', f: () => 'Personne n’a rien compris. Mission accomplie.' }],
  },
  pepite: {
    w: g => g.acad.some(k => k.age >= 15) && g.sq.length < 30 ? .6 : 0, from: fixed('Académie'), t: 'Un jeune crève l’écran',
    mk: g => ({ id: [...g.acad].filter(k => k.age >= 15).sort((a, b) => b.r - a.r)[0].id }),
    x: (g, c) => { const k = g.acad.find(x => x.id === c.id); if (!k) return 'Le jeune n’est plus à l’académie.'; const [lo, hi] = kidRange(k); return `${esc(k.n)}, ${k.age} ans, ${POS[k.pos].toLowerCase()}, niveau ${k.r}, talent estimé ${lo}–${hi}. Trois clubs l’ont repéré en tournoi.`; },
    ch: (g, c) => {
      const k = g.acad.find(x => x.id === c.id);
      if (!k) return gone;
      const pr = Math.round(6e5 * Math.pow(1.205, k.r - 60) * 1.4 * (1 + (k.pot - k.r) * .03) * 1.2 / 1e3) * 1e3;
      return [
        { l: 'Lui faire signer pro tout de suite', h: 'Effectif ▲ · Supporters ▲', f: () => { signKid(g, k); g.supp += 3; return `${k.n} signe pro. Sa grand-mère pleure en tribune.`; } },
        { l: `Le vendre ${money(pr)}`, h: 'Caisse ▲ · Supporters ▼', f: () => { g.acad = g.acad.filter(x => x !== k); g.cash += pr; g.supp -= 2; return 'Vendu. Le kop parle déjà de « hold-up ».'; } },
        { l: 'Le garder à l’académie', h: 'Pari', f: () => random() < .6 ? 'Il reste. Pour l’instant.' : (g.acad = g.acad.filter(x => x !== k), 'Un club rival l’a débauché : ses parents ont signé ailleurs.') }];
    },
  },
  maireSub: {
    w: g => g.npc && g.npc.maire.rel >= 68 && !g.subY ? 1.2 : 0, from: g => nm(g, 'maire'), t: 'Coup de pouce de la mairie',
    x: g => `${esc(nm(g, 'maire'))} apprécie ta collaboration et propose une subvention pour les missions d’intérêt général du club (formation, actions sociales).`,
    ch: g => [
      { l: `Accepter (${money(150e3 * sq2(g))})`, h: 'Caisse ▲ · Maire ▲', f: () => { g.subY = g.year; g.cash += 150e3 * sq2(g); rel(g, 'maire', 3); return 'Convention signée en conseil municipal.'; } },
      { l: 'L’affecter au centre de formation', h: 'Formation ▲ · Médias ▲', f: () => { g.subY = g.year; g.cash += 150e3 * sq2(g); g.media += 3; rel(g, 'maire', 6, 'Tu as investi sa subvention dans les jeunes'); return 'Photo avec les U13 en mairie. Le maire est ravi.'; } }],
  },
  maireLoyer: {
    w: g => g.npc && g.npc.maire.rel < 30 && g.inf && !g.inf.own && !g.loyY ? 1.5 : 0, from: g => nm(g, 'maire'), t: 'Le loyer augmente',
    x: g => `${esc(nm(g, 'maire'))} annonce une hausse de 25 % du loyer du stade « pour équilibrer les comptes de la ville ».${memTxt(g, 'maire')}`,
    ch: g => [
      { l: 'Négocier un compromis', h: 'Pari', f: () => { g.loyY = g.year; if (random() < .5) { g.inf!.rentMul = (g.inf!.rentMul || 1) * 1.1; rel(g, 'maire', 8, 'Vous avez trouvé un compromis sur le loyer'); return 'Hausse limitée à 10 %.'; } g.inf!.rentMul = (g.inf!.rentMul || 1) * 1.25; return 'Le maire ne cède rien.'; } },
      { l: 'Accepter', h: 'Charges ▲ · Maire ▲', f: () => { g.loyY = g.year; g.inf!.rentMul = (g.inf!.rentMul || 1) * 1.25; rel(g, 'maire', 10, 'Tu as accepté la hausse du loyer'); return 'Le loyer augmente. Les relations se réchauffent.'; } },
      { l: 'Menacer de déménager', h: 'Médias ▲ · Maire ▼▼', f: () => { g.loyY = g.year; g.media += 3; rel(g, 'maire', -15, 'Tu as menacé de quitter la ville'); if (random() < .4) return 'Le maire recule. Pour cette fois.'; g.inf!.rentMul = (g.inf!.rentMul || 1) * 1.25; return 'Le maire maintient sa hausse et te traite de « mercenaire ».'; } }],
  },
  tifo: {
    w: g => g.npc && g.npc.ultra.rel >= 70 && nextOpp(g) ? 1 : 0, from: g => `${nm(g, 'ultra')}, leader des ultras`, t: 'Un tifo géant',
    x: g => `${esc(nm(g, 'ultra'))} prépare un tifo géant pour le prochain match et demande un coup de main pour le matériel.`,
    ch: g => [
      { l: `Financer le tifo (${money(15e3 * sq2(g))})`, h: 'Supporters ▲ · Ultras ▲', f: () => { g.cash -= 15e3 * sq2(g); g.supp += 6; g.morale += 1; rel(g, 'ultra', 8, 'Tu as financé leur tifo'); return 'Le stade entier est recouvert aux couleurs du club. Frissons garantis.'; } },
      { l: 'Les laisser se débrouiller', h: 'Ultras ▼', f: () => { rel(g, 'ultra', -4); g.supp += 2; return 'Le tifo est plus modeste, mais il a de la gueule.'; } }],
  },
  greve: {
    w: g => g.npc && g.npc.ultra.rel < 28 ? 2 : 0, from: g => `${nm(g, 'ultra')}, leader des ultras`, t: 'Grève des encouragements',
    x: g => `Les ultras annoncent une grève des encouragements : silence total en tribune pendant 20 minutes.${memTxt(g, 'ultra')}`,
    ch: g => [
      { l: 'Les recevoir pour apaiser', h: 'Ultras ▲ · Médias ▼', f: () => { rel(g, 'ultra', 15, 'Tu les as reçus pendant leur grève'); g.media -= 2; return 'Discussion tendue mais utile. La grève est suspendue.'; } },
      { l: 'Ignorer', h: 'Supporters ▼▼', f: () => { g.supp -= 8; g.morale -= 1; return 'Un silence glacial. Les joueurs l’ont senti.'; } },
      { l: 'Interdire de stade les meneurs', h: 'Médias ▲ · Ultras ▼▼▼', f: () => { rel(g, 'ultra', -25, 'Tu as fait interdire de stade ses proches'); g.media += 5; g.supp -= 5; return 'La préfecture applaudit. Le kop, beaucoup moins.'; } }],
  },
  agentDeal: {
    w: g => g.npc && g.npc.agent.rel >= 55 && win(g) && g.market && g.market.length ? 1.3 : 0, from: g => `${nm(g, 'agent')}, agent de joueurs`, t: 'Un agent te fait une fleur',
    mk: g => { const c = g.market!.map(m => ({ m, p: findP(g, m.cid, m.id) })).filter(x => x.p).sort((a, b) => b.p!.r - a.p!.r)[0]; return c ? { cid: c.m.cid, id: c.p!.id } : {}; },
    x: (g, c) => { const p = c.id ? findP(g, c.cid, c.id) : null; return p ? `${esc(nm(g, 'agent'))} représente ${esc(p.n)} (note ${p.r}). Par amitié, il peut faire baisser l’indemnité de 20 %.` : 'Le joueur a déjà signé ailleurs.'; },
    ch: (g, c) => {
      const p = c.id ? findP(g, c.cid, c.id) : null;
      return !p ? gone : [
        { l: 'Ouvrir les négociations à prix d’ami', h: 'Agent ▲', f: () => { rel(g, 'agent', 5, 'Tu as fait affaire avec lui'); startNeg(c.cid, c.id, .8); return 'Tu décroches ton téléphone.'; } },
        { l: 'Décliner', h: 'Agent ▼', f: () => { rel(g, 'agent', -5); return 'Il range son carnet. Pour l’instant.'; } }];
    },
  },
  agentPoison: {
    w: g => g.npc && g.npc.agent.rel < 30 && g.sq.length > 12 ? 1.2 : 0, from: g => `${nm(g, 'agent')}, agent de joueurs`, t: 'Un agent sème le trouble',
    mk: g => ({ id: pick(top(g, 8)).id }),
    x: (g, c) => { const p = S(g, c.id); return p ? `${esc(nm(g, 'agent'))}, avec qui tu es en froid, raconte à ${esc(p.n)} qu’il « mérite un club plus ambitieux ».${memTxt(g, 'agent')}` : 'Le joueur n’est plus au club.'; },
    ch: (g, c) => !S(g, c.id) ? gone : [
      { l: 'Rassurer le joueur (revalorisation de 10 %)', h: 'Masse salariale ▲', f: () => { const p = S(g, c.id)!; p.w = Math.round(p.w * 1.1 / 1e3) * 1e3; p.mor = cl(p.mor! + 15); return 'Le joueur reste concentré.'; } },
      { l: 'Faire la paix avec l’agent (dîner d’affaires)', h: `Caisse −${money(20e3 * sq2(g))} · Agent ▲`, f: () => { g.cash -= 20e3 * sq2(g); rel(g, 'agent', 20, 'Vous avez enterré la hache de guerre'); return 'Un dîner, une poignée de main, et l’affaire est close.'; } },
      { l: 'Ignorer', h: 'Moral ▼', f: () => { S(g, c.id)!.mor! -= 20; return 'Le joueur commence à regarder ailleurs.'; } }],
  },
  portrait: {
    w: g => g.npc && g.npc.journ.rel >= 70 ? 1 : 0, from: g => `${nm(g, 'journ')}, L’Écho Sportif`, t: 'Portrait flatteur',
    x: g => `${esc(nm(g, 'journ'))} veut te consacrer un grand portrait : « Le président qui réveille le club ».`,
    ch: g => [
      { l: 'Accepter', h: 'Médias ▲▲', f: () => { g.media += 8; g.actio += 2; rel(g, 'journ', 3); return 'Double page en couleur. Ta mère l’a encadrée.'; } },
      { l: 'Rester discret', h: '—', f: () => 'Tu préfères laisser parler le terrain.' }],
  },
  scoop: {
    w: g => g.npc && g.npc.journ.rel < 30 ? 1.5 : 0, from: g => `${nm(g, 'journ')}, L’Écho Sportif`, t: 'Article à charge',
    x: g => `${esc(nm(g, 'journ'))} publie une enquête sur « la gestion opaque » du club.${memTxt(g, 'journ')}`,
    ch: g => [
      { l: 'Exiger un droit de réponse', h: 'Médias ▲ · Journaliste ▼', f: () => { g.media += 2; rel(g, 'journ', -5); return 'Ta réponse est publiée en page 14, entre deux annonces immobilières.'; } },
      { l: 'L’inviter à visiter le club', h: 'Journaliste ▲', f: () => { rel(g, 'journ', 15, 'Tu lui as ouvert les portes du club'); g.media -= 2; return 'Il repart avec des notes… et un peu moins de certitudes.'; } },
      { l: 'Porter plainte', h: 'Pari', f: () => random() < .4 ? (g.media += 5, 'Le journal publie un rectificatif.') : (g.media -= 6, g.cash -= 20e3 * sq2(g), rel(g, 'journ', -10, 'Tu lui as fait un procès'), 'Plainte classée sans suite. L’affaire fait encore plus de bruit.') }],
  },
  rivalPique: {
    w: g => { const o = nextOpp(g); return o && o.id === g.rival ? 3 : 0; }, from: g => `${nm(g, 'rival')}, président de ${clubName(g, g.rival!)}`, t: 'Le président rival provoque',
    x: g => `${esc(nm(g, 'rival'))} déclare avant le derby que ton club est « un petit club avec un grand parking ».${memTxt(g, 'rival')}`,
    ch: g => [
      { l: 'Répliquer sèchement', h: 'Supporters ▲ · Médias ▼', f: () => { rel(g, 'rival', -10, 'Vous vous êtes clashés avant un derby'); rel(g, 'ultra', 5); g.supp += 4; g.media -= 2; g.morale += 1; return 'Ta réponse devient virale. Le derby s’annonce bouillant.'; } },
      { l: 'Répondre avec humour', h: 'Médias ▲', f: () => { g.media += 4; rel(g, 'rival', 3); return '« Au moins, on se gare facilement. » La salle de presse éclate de rire.'; } },
      { l: 'Ne pas répondre', h: '—', f: () => { g.supp -= 1; return 'Le kop aurait aimé un peu plus de répondant.'; } }],
  },
  actioInjection: {
    w: g => g.npc && g.npc.actio.rel >= 70 && win(g) && !g.injY ? 1 : 0, from: g => nm(g, 'actio'), t: 'L’actionnaire met la main à la poche',
    x: g => `${esc(nm(g, 'actio'))} est satisfait de ta gestion et propose une enveloppe pour le mercato.`,
    ch: g => [
      { l: `Accepter (${money(.5e6 * dm(g))})`, h: 'Caisse ▲▲', f: () => { g.injY = g.year; g.cash += .5e6 * dm(g); rel(g, 'actio', -5); return 'Le virement arrive dans l’heure. Il attend des résultats.'; } },
      { l: 'Décliner poliment', h: 'Actionnaires ▲', f: () => { g.injY = g.year; rel(g, 'actio', 5); g.actio += 4; return 'Il apprécie ta prudence.'; } }],
  },
  deadline: {
    w: g => {
      const n = g.cal![g.ci!];
      return win(g) && n && (() => { const d = new Date(n.d), m = d.getMonth(), dd = d.getDate(); return (m === 7 && dd >= 25) || (m === 0 && dd >= 26); })() ? 7 : 0;
    },
    from: fixed('Cellule de recrutement'), t: 'Dernier jour du mercato',
    mk: g => {
      const p = pick(top(g, 4)), b = buyerFor(g, p, g.div), fa = [...g.free].filter(x => x.r >= LVL[g.div] && x.age <= 31).sort((a, b) => b.r - a.r)[0];
      return { id: p.id, o: Math.round(val(p) * R(1.3, 1.7) / 1e4) * 1e4, b: b ? b.id : null, cl: b ? b.n : pick(EUC), fa: fa ? fa.id : null };
    },
    x: (g, c) => { const p = S(g, c.id), f = c.fa ? g.free.find(x => x.id === c.fa) : null; return `Les téléphones chauffent. ${p ? `${esc(c.cl)} dégaine une offre de ${money(c.o)} pour ${esc(p.n)}, à prendre avant minuit.` : ''}${f ? ` Et ${esc(f.n)} (note ${f.r}, libre) cherche un club en urgence.` : ''}`; },
    ch: (g, c) => {
      const p = S(g, c.id), f = c.fa ? g.free.find(x => x.id === c.fa) : null, o: Choice[] = [];
      if (p) o.push({ l: `Accepter l’offre pour ${p.n}`, h: 'Caisse ▲▲ · Supporters ▼', f: () => { transferOut(g, p, c.o, g.clubs[c.b]); g.supp -= 6; setForm(g); return 'Signé à 23 h 58. Le fax a chauffé.'; } });
      if (f) o.push({ l: `Faire signer ${f.n} (libre)`, h: 'Négociation express', f: () => { startNeg('FREE', f.id); return 'Tu as quelques heures pour conclure.'; } });
      o.push({ l: 'Garder son calme', h: '—', f: () => 'Le mercato ferme. Ton effectif reste tel quel.' });
      return o;
    },
  },
  tloffre: {
    w: g => g.sq.some(p => p.tl) ? 3 : 0, from: fixed('Service des transferts'), t: 'Offre pour un joueur en vente',
    mk: g => { const p = pick(g.sq.filter(x => x.tl)), b = buyerFor(g, p, 0); return { id: p.id, o: Math.round(val(p) * R(.7, 1.05) / 1e4) * 1e4, b: b ? b.id : null, cl: b ? b.n : pick(EUC) }; },
    x: (g, c) => { const p = S(g, c.id); return p ? `${esc(c.cl)} propose ${money(c.o)} pour ${esc(p.n)}, que tu as placé sur la liste des transferts. Valeur estimée : ${money(val(p))}.` : 'Le joueur n’est plus au club.'; },
    ch: (g, c) => !S(g, c.id) ? gone : [
      { l: 'Accepter', h: `Caisse +${money(c.o)}`, f: () => { const p = S(g, c.id)!; transferOut(g, p, c.o, g.clubs[c.b]); setForm(g); return `${p.n} fait ses cartons.`; } },
      { l: 'Contre-proposition (+15 %)', h: 'Pari', f: () => { if (random() < .5) { const p = S(g, c.id)!; transferOut(g, p, Math.round(c.o * 1.15 / 1e4) * 1e4, g.clubs[c.b]); setForm(g); return `Accord à ${money(c.o * 1.15)}.`; } return 'Ils ont refusé et raccroché.'; } },
      { l: 'Refuser', h: '—', f: () => 'Pas assez. On attend mieux.' }],
  },
  malheureux: {
    w: g => g.sq.some(p => p.mor! < 25 && !p.tl) ? 2 : 0, from: fixed('Agent de joueur'), t: 'Il veut partir',
    mk: g => ({ id: g.sq.filter(p => p.mor! < 25 && !p.tl).sort((a, b) => b.r - a.r)[0].id }),
    x: (g, c) => { const p = S(g, c.id); return p ? `L’agent de ${esc(p.n)} (moral ${Math.round(p.mor!)}) annonce que son joueur veut quitter le club « pour son épanouissement ».` : 'Le joueur n’est plus au club.'; },
    ch: (g, c) => !S(g, c.id) ? gone : [
      { l: 'Le placer sur la liste des transferts', h: 'Offres à venir', f: () => { S(g, c.id)!.tl = 1; S(g, c.id)!.mor! += 10; return 'Il est soulagé. Les clubs sont prévenus.'; } },
      { l: 'Le convaincre avec une revalorisation (+20 %)', h: 'Masse salariale ▲', f: () => { const p = S(g, c.id)!; p.w = Math.round(p.w * 1.2 / 1e3) * 1e3; p.mor = cl(p.mor! + 35); return 'Un avenant et un dîner plus tard, il reste.'; } },
      { l: 'Refuser net', h: 'Vestiaire ▼', f: () => { g.morale -= 1; S(g, c.id)!.mor! -= 5; return 'Il traîne les pieds. Le vestiaire le remarque.'; } }],
  },
  derby: {
    w: g => { const o = nextOpp(g); return o && o.id === g.rival ? 5 : 0; }, from: fixed('Préfecture'), t: 'Semaine de derby',
    x: g => `Le prochain match est le derby contre ${esc(clubName(g, g.rival!))}, présidé par ${esc(nm(g, 'rival'))}. La préfecture demande un dispositif de sécurité renforcé.`,
    ch: g => [
      { l: `Dispositif complet (${money(40e3 * sq2(g))})`, h: 'Caisse ▼ · Sécurité', f: () => { g.cash -= 40e3 * sq2(g); return 'Tout est prêt. Le kop prépare un tifo géant.'; } },
      { l: 'Dispositif minimum', h: 'Pari', f: () => random() < .6 + .25 * lv(g, 'sec') ? 'Tout s’est bien passé.' : (g.cash -= 60e3 * sq2(g), g.media -= 6, 'Des fumigènes, une amende de la commission de discipline et des images partout.') },
      { l: 'Augmenter le prix du billet de 5 €', h: 'Recettes ▲ · Supporters ▼', f: () => { g.price += 5; g.supp -= 4; return 'Le derby se paie. Le kop grince.'; } }],
  },
  retour: {
    w: g => top(g, 11).some(p => p.inj! >= 1 && p.inj! <= 2) ? 2.5 : 0, from: fixed('Staff médical'), t: 'Retour anticipé ?',
    mk: g => ({ id: top(g, 11).find(p => p.inj! >= 1 && p.inj! <= 2)!.id }),
    x: (g, c) => { const p = S(g, c.id); return p ? `${esc(p.n)} (${esc(p.it || 'blessure')}) devrait encore manquer ${p.inj} semaine${p.inj! > 1 ? 's' : ''}. Le coach le veut pour le prochain match.` : 'Le joueur n’est plus au club.'; },
    ch: (g, c) => {
      const p = S(g, c.id);
      if (!p || !p.inj) return gone;
      const o: Choice[] = [
        { l: 'Le faire jouer', h: 'Coach ▲ · Gros risque de rechute', f: () => { p.inj = 0; p.fr = 4; p.rk = Math.max(.1, .35 - .05 * g.med.kine); g.coach.conf += 3; return 'Il joue, strappé de partout. On croise les doigts.'; } },
        { l: 'Attendre la guérison', h: 'Coach ▼', f: () => { g.coach.conf -= 3; return 'Le coach grogne, le médecin approuve.'; } }];
      if (g.med.doc >= 2) o.push({ l: 'Protocole accéléré du médecin', h: `Caisse −${money(25e3 * sq2(g))} · Risque modéré`, f: () => { g.cash -= 25e3 * sq2(g); p.inj = 0; p.fr = 3; p.rk = .12; return 'Soins intensifs : il est apte, avec prudence.'; } });
      return o;
    },
  },
  presse: {
    w: g => g.last && g.last.us != null && Math.abs((g.last.us as number) - (g.last.th as number)) >= 3 ? 4 : 0, from: fixed('Salle de presse'), t: 'Conférence d’après-match',
    x: g => `Après ce ${g.last!.us}-${g.last!.th}, la salle de presse est pleine à craquer.`,
    ch: g => [
      { l: 'Ton calme et posé', h: 'Médias ▲', f: () => { g.media += 3; return 'Sobre, efficace. Les journalistes rangent leurs stylos.'; } },
      { l: 'Ton offensif', h: 'Supporters ▲ · Médias ▼', f: () => { g.supp += 5; g.media -= 3; return 'Ta tirade tourne en boucle sur les réseaux.'; } },
      { l: 'Langue de bois', h: '—', f: () => '« Le football, c’est le football. » Profond.' }],
  },
  ego: {
    w: g => g.coach.ego > 55 && g.coach.conf < 40 ? 3 : 0, from: fixed('Conférence de presse'), t: 'Le coach se lâche',
    x: g => `${esc(g.coach.n)} déclare que « certains, en haut, ne comprennent rien au football ».`,
    ch: g => [
      { l: 'Recadrer en privé', h: 'Coach ▼ (léger)', f: () => { g.coach.conf -= 5; g.media += 1; return 'Explication franche, porte fermée.'; } },
      { l: 'Répondre publiquement', h: 'Supporters ▲ · Médias ▼ · Coach ▼▼', f: () => { g.media -= 5; g.supp += 2; g.coach.conf -= 15; return 'Le feuilleton fait le bonheur de la presse.'; } },
      { l: 'Laisser couler', h: 'Actionnaires ▼', f: () => { g.actio -= 4; return 'Les actionnaires trouvent que tu manques d’autorité.'; } }],
  },
  ecole: {
    w: () => .6, from: fixed('École du quartier'), t: 'Des places pour les enfants',
    x: () => 'L’école du quartier demande des places gratuites pour 400 enfants lors du prochain match.',
    ch: g => [
      { l: 'Offrir les places', h: 'Supporters ▲ · Médias ▲', f: () => { g.supp += 4; g.media += 4; g.cash -= 400 * g.price; return 'Une tribune pleine de minots qui chantent faux. Magnifique.'; } },
      { l: 'Refuser', h: 'Médias ▼', f: () => { g.media -= 3; return '« Le club qui snobe les enfants. » Aïe.'; } }],
  },
  naming: {
    w: g => g.div >= 1 && g.spons && !g.spons.c.naming ? .5 : 0, from: fixed('Service commercial'), t: 'Naming du stade',
    mk: g => ({ b: pick(['Assurances Tranquilou', 'Banque Mutuelle Locale', 'ÉnergiePlus']), a: Math.round(R(.8, 1.3) * DIV[g.div].sp * .3) }),
    x: (g, c) => `${c.b} veut rebaptiser ton stade « ${c.b} Arena » pour ${money(c.a)} par saison.`,
    ch: (g, c) => [
      { l: 'Signer', h: 'Sponsoring ▲ · Supporters ▼', f: () => { rel(g, 'ultra', -10, 'Tu as vendu le nom du stade'); g.spons!.c.naming = { id: uid(), b: c.b, a: c.a, y: 3 } as never; g.spons!.off.naming = []; g.sponsor = spTotal(g); g.supp -= 7; return 'Le stade porte désormais un nom de contrat d’assurance.'; } },
      { l: 'Refuser', h: 'Supporters ▲', f: () => { g.supp += 2; return 'Le stade garde son âme. Et son nom.'; } }],
  },
  // une question de conférence de presse (src/events/presse.ts) : jamais tirée au hasard
  conf: confDossier,
  // l'assemblée générale de fin de saison (src/events/assemblee.ts) : jamais tirée au hasard
  ag: agDossier,
  // revendication d'un groupe de supporters (src/events/supporters.ts) : jamais tirée au hasard
  grp: grpDossier,
  // un appel du dernier jour du mercato (src/events/deadline.ts) : jamais tiré au hasard
  dl: dlDossier,
};

/**
 * Nouveaux dossiers de la semaine : 1 ou 2 pendant le mercato, sinon 0 à 2 (une semaine sur deux environ) ;
 * chacun tiré selon son poids, sans doublon.
 */
export function genEvents(g: GameState): void {
  const n = win(g) ? (random() < .5 ? 2 : 1) : (random() < .5 ? 1 : random() < .2 ? 2 : 0);
  const used = new Set<string>();
  for (let i = 0; i < n; i++) {
    const ks = Object.keys(E).filter(k => !used.has(k)), ws = ks.map(k => +E[k].w(g)), tot = ws.reduce((a, b) => a + b, 0);
    if (!tot) break;
    let x = random() * tot, k = ks[0];
    for (let j = 0; j < ks.length; j++) { x -= ws[j]; if (x <= 0 && ws[j] > 0) { k = ks[j]; break; } }
    used.add(k);
    g.pending.push({ id: k, c: E[k].mk ? E[k].mk!(g) : {} });
  }
}

/**
 * Jauges bornées après un choix (0-100 ; moral collectif −5 à 5 ; billet à 5 € au moins ; moral de chaque joueur 0-100).
 * C'est la version de ui.js, qui remplace dans le jeu celle (sans le moral des joueurs) d'events.js.
 */
export function clampAll(g: GameState): void {
  g.actio = cl(g.actio); g.supp = cl(g.supp); g.media = cl(g.media); g.morale = cl(g.morale, -5, 5); g.coach.conf = cl(g.coach.conf); g.price = Math.max(5, g.price);
  g.sq.forEach(p => { p.mor = cl(p.mor!); });
}
/** Après chaque action du président (ui.js act, sans sauvegarde ni affichage) : joueur imposé parti, jauges bornées */
export function act(g: GameState): void {
  if (g.forced && !S(g, g.forced)) g.forced = null;
  clampAll(g);
  // succès du président (réglage : rien sans lui)
  verifierSucces(g);
}

/** Choix i pour le premier dossier en attente ; les actionnaires peuvent te révoquer */
export function choose(g: GameState, i: number): void {
  const ev = g.pending[0];
  if (!ev || ev.out != null) return;
  const c = E[ev.id].ch(g, ev.c)[i];
  ev.out = c.f(ev.c) || '';
  log(g, `${E[ev.id].t} : ${c.l.toLowerCase()}.`);
  clampAll(g);
  if (g.actio <= 0) { g.over = 'Les actionnaires ont voté ta révocation.'; g.modal = { k: 'over' }; }
}

/** Conditions d'une prolongation : +15 % (ou 110 % du salaire de référence), prime de signature de 30 % */
export const renewTerms = (p: Player): { w: number; fee: number } => {
  const w = Math.round(Math.max(p.w * 1.15, wageOf(p) * 1.1) / 1e3) * 1e3;
  return { w, fee: Math.round(w * .3) };
};
