// Actions nommées : tout ce qu'un bouton de l'interface fait à la partie. L'interface (ui.js) n'écrit plus directement
// dans l'état : elle appelle une action, puis enregistre et redessine (act). Portage fidèle des gestionnaires de clics
// de ui.js (vérifié par tests/unit/actions.test.ts), même ordre de tirages au hasard.
// Ce qui ne touche que l'écran (onglet ouvert, fiche affichée, tri, négociation à l'écran…) reste dans ui.js.
import type { GameState } from './types.ts';
import { CONS, DIV, type ConsigneK } from './data/football.ts';
import { COLS, EXT, ITEMS, MEDS, REG, SEAT, SLOTS } from './data/economy.ts';
import { cl, R, random } from './util/random.ts';
import { aboSales, money } from './economy/finances.ts';
import { costOf, lv, sq2 } from './economy/stadium.ts';
import { spTotal } from './economy/sponsors.ts';
import { projLabel } from './economy/projects.ts';
import { dm } from './economy/stadium.ts';
import { leaveClub, log, S, setForm, signKid } from './world/ourclub.ts';
import { genCoach, hire } from './world/coach.ts';
import { genScout } from './world/scouting.ts';
import { loanOut, negClub, negPlayer, startNeg, type Neg } from './world/negotiation.ts';
import { rel } from './events/npc.ts';
import { E, genEvents } from './events/dossiers.ts';
import { startSeason, type Setup } from './season/newgame.ts';
import { n2Season } from './season/seasonEnd.ts';
import { advance } from './season/advance.ts';
import { villeNommee, VILLES } from './world/villes.ts';
import { grosMatch } from './season/consignes.ts';
import type { Db } from './world/market.ts';

// --- Le calendrier ---
/**
 * « Continuer » : joue la prochaine date du calendrier (advance). Rien tant qu'un dossier attend une réponse, qu'une
 * fenêtre est ouverte (bilan, objectif…), que le mandat est fini ou que la saison n'a plus de date ; renvoie si l'étape a eu lieu.
 */
export function continuer(g: GameState, db: Db | null = null): boolean {
  if (g.pending.length || g.over || g.modal || !g.cal![g.ci!]) return false;
  advance(g, db);
  return true;
}

// --- Identité du club ---
/** Blason : forme (sh), motif (pat), symbole (sym)… */
export function choisirBlason(g: GameState, k: string, v: number): void {
  (g.club.cr = g.club.cr || { sh: 0, pat: 1, sym: 0, jp: 1 })[k] = v;
}
export function choisirCouleurs(g: GameState, i: number): void {
  const [a, b] = COLS[i];
  g.club.c1 = a; g.club.c2 = b;
}
export function changerDevise(g: GameState, t: string): void { g.club.motto = t.slice(0, 40); }
export function matchsEnDirect(g: GameState, on: boolean): void { g.opt!.live = on; }
export function fixerPrix(g: GameState, prix: number): void { g.price = prix; }

// --- Écrans d'information ---
export function finirTuto(g: GameState): void { g.tuto = 2; }
export function fermerCelebration(g: GameState): void { g.celeb!.shift(); }
/** Hommage à une légende du club avant un match */
export function rendreHommage(g: GameState, i: number): void {
  const l = g.legends![i];
  l.hon = 1; g.supp += 4; g.media += 2;
  rel(g, 'ultra', 6, `Tu as rendu hommage à ${l.n}`);
  log(g, `Hommage à ${l.n} avant le match : le stade se lève.`);
}

// --- Sponsors ---
export function signerSponsor(g: GameState, k: string, id: string): void {
  const o = g.spons!.off[k].find(x => x.id === id);
  if (!o) return;
  g.spons!.c[k] = { ...o }; g.spons!.off[k] = [];
  if (o.risky) { g.media -= 6; g.supp -= 3; }
  g.sponsor = spTotal(g);
  log(g, `${SLOTS[k].n} : contrat signé avec ${o.b} (${money(o.a)} par saison, ${o.y} saison${o.y > 1 ? 's' : ''}).`);
  g.news.unshift(`${o.b} devient partenaire de ${g.club.name}`);
}
/** Mise en concurrence : un quart des offres se retire, les autres changent de montant (−3 % à +20 %) */
export function mettreEnConcurrence(g: GameState, k: string): void {
  g.spons!.comp[k] = 1;
  const before = g.spons!.off[k].length;
  g.spons!.off[k] = g.spons!.off[k].filter(() => random() > .25).map(o => ({ ...o, a: Math.round(o.a * R(.97, 1.2) / 1e3) * 1e3 }));
  const n = g.spons!.off[k].length;
  log(g, `Mise en concurrence pour l’emplacement ${SLOTS[k].n.toLowerCase()} : ${n} offre${n > 1 ? 's' : ''} restante${n > 1 ? 's' : ''} sur ${before}.`);
}

// --- Dossiers du président ---
/** Réponse i au premier dossier ; false s'il n'y a rien à répondre */
export function repondreDossier(g: GameState, i: number): boolean {
  const ev = g.pending[0];
  if (!ev || ev.out != null) return false;
  const c = E[ev.id].ch(g, ev.c)[i];
  ev.out = c.f(ev.c) || '';
  log(g, `${E[ev.id].t} : ${c.l.toLowerCase()}.`);
  if (g.actio <= 0) { g.over = 'Les actionnaires ont voté ta révocation.'; g.modal = { k: 'over' }; }
  return true;
}
export function dossierSuivant(g: GameState): void { g.pending.shift(); }

// --- Début et fin de saison ---
/** Objectif annoncé aux actionnaires : 0 maintien, 1 top 8, 2 montée (podium en Ligue 1) */
export function annoncerObjectif(g: GameState, o: number): void {
  g.obj = o; g.aboStep = 1;
  log(g, `Objectif annoncé : ${['maintien', 'top 8', g.div < 2 ? 'montée' : 'podium'][g.obj]}.`);
}
/** Campagne d'abonnements à 50, 70 ou 90 % du prix du billet (i = 0, 1, 2), puis premiers dossiers */
export function lancerAbonnements(g: GameState, i: number): void {
  const x = [.5, .7, .9][i], d = DIV[g.div], pr = Math.round(d.ref * x * 17), n = aboSales(g, x);
  g.abo = { n, rev: n * pr }; g.cash += n * pr; g.aboStep = 0; g.modal = null;
  log(g, `Campagne d’abonnements : ${n.toLocaleString('fr-FR')} abonnés à ${pr} €.`);
  genEvents(g);
}
export function nouvelleSaison(g: GameState, db: Db | null = null): void { g.dncgApp = 0; startSeason(g, db); }
export function saisonNationale2(g: GameState): void { n2Season(g); }
/** Appel d'une décision de la DNCG (une fois par été) : chances selon les actionnaires et la trésorerie */
export function faireAppel(g: GameState): void {
  g.dncgApp = 1; g.cash -= 30e3 * sq2(g);
  const ch = .25 + g.actio / 400 + (g.cash > 0 ? .15 : 0), lines = g.modal!.lines as string[];
  if (random() < ch) { g.dncg = null; lines.push('<b>Appel gagné :</b> la commission d’appel lève les mesures de la DNCG.'); }
  else lines.push('<b>Appel rejeté :</b> la décision de la DNCG est confirmée.');
}

// --- Entraîneur, effectif ---
export function proposerEntraineurs(g: GameState): void { g.cands = [0, 1, 2].map(() => genCoach(g.div)); }
/** Engage le i-ème candidat (l'entraîneur actuel est licencié) */
export function engagerEntraineur(g: GameState, i: number): void { hire(g, i); }
/** Consigne à l'entraîneur pour le prochain match, seulement si c'est un gros match (null : aucune consigne) */
export function donnerConsigne(g: GameState, k: ConsigneK | null): void {
  if (!k || !CONS[k]) { delete g.cons; return; }
  if (!grosMatch(g)) return;
  g.cons = { ci: g.ci!, k };
}
export function preterJoueur(g: GameState, id: string): void {
  const p = S(g, id);
  if (p) loanOut(g, p);
  setForm(g);
}
/** Libère un joueur (indemnité : la moitié du salaire restant) ou renvoie un joueur prêté à son club */
export function libererJoueur(g: GameState, id: string): void {
  const p = S(g, id);
  if (!p) return;
  leaveClub(g, p, 'libéré');
  const c = p.loan ? 0 : p.w * p.ct * .5;
  g.cash -= c; g.sq = g.sq.filter(x => x !== p);
  if (!p.loan) { p.ct = 0; g.free.push(p); }
  log(g, p.loan ? `${p.n} renvoyé à son club.` : `${p.n} libéré (${money(c)} d’indemnités).`);
  setForm(g);
}
/** Impose un joueur dans le onze (le coach perd 8 de confiance) ; id = '0' rend la main au coach */
export function imposerJoueur(g: GameState, id: string): void {
  if (id === '0') { g.forced = null; log(g, 'Le coach retrouve les pleins pouvoirs sur la compo.'); return; }
  const p = S(g, id)!;
  g.forced = p.id; g.coach.conf -= 8;
  log(g, `Le président impose ${p.n} dans le onze. Le coach serre les dents.`);
}
/** Met un joueur sur la liste des transferts (−5 de moral), ou l'en retire */
export function listeTransferts(g: GameState, id: string): void {
  const p = S(g, id)!;
  p.tl = p.tl ? 0 : 1;
  if (p.tl) { p.mor! -= 5; log(g, `${p.n} est placé sur la liste des transferts.`); }
}

// --- Recrutement ---
export function proposerRecruteurs(g: GameState): void { g.scands = [0, 1, 2].map(() => genScout(g)); }
export function embaucherRecruteur(g: GameState, i: number): void {
  const sc = g.scands![i];
  g.scouts.push(sc); g.cash -= sc.sal * .2; g.scands = null;
  log(g, `${sc.n} rejoint la cellule de recrutement (niveau ${sc.lv}).`);
}
export function renvoyerRecruteur(g: GameState, id: string): void { g.scouts = g.scouts.filter(x => x.id !== id); }
/** Envoie un recruteur prospecter une région (ou le rappelle : reg vide) */
export function envoyerRecruteur(g: GameState, id: string, reg: string): boolean {
  const sc = g.scouts.find(x => x.id === id);
  if (!sc) return false;
  sc.reg = reg || null; sc.wk = 0;
  if (sc.reg) log(g, `${sc.n} part prospecter : ${REG[sc.reg].n}.`);
  return true;
}
export function retirerRapport(g: GameState, i: number): void { g.short.splice(i, 1); }

// --- Négociation en cours (affichée par l'interface, qui la garde jusqu'à sa fermeture) ---
/**
 * Ouvre la négociation d'un joueur signalé par un recruteur : sa vraie note est révélée. Renvoie la négociation à
 * afficher (l'actuelle si le joueur n'est plus trouvable, comme dans l'original).
 */
export function negocierRapport(g: GameState, i: number, cur: Neg | null): Neg | null {
  const x = g.short[i], neg = startNeg(g, x.cid, x.p.id, x.disc) ?? cur;
  if (neg && neg.stage !== 'done') neg.msg = `Vraie note révélée pendant les discussions : ${x.p.r} (estimée ${x.rl}–${x.rh}).`;
  return neg;
}
/**
 * Ouvre la négociation d'un joueur (cid : son club, 'ME' pour prolonger l'un des nôtres ; disc : remise du rapport d'un
 * recruteur). Renvoie la négociation à afficher : l'actuelle si le joueur refuse de discuter ou n'est plus trouvable.
 */
export function ouvrirNegociation(g: GameState, cid: string, id: string, cur: Neg | null, disc?: number): Neg | null {
  return startNeg(g, cid, id, disc) ?? cur;
}
/** Offre au club vendeur : f × le prix demandé (indemnité) */
export function offreAuClub(g: GameState, neg: Neg, f: number): void { negClub(g, neg, f); }
/** Offre au joueur : f × le salaire demandé */
export function offreAuJoueur(g: GameState, neg: Neg, f: number): void { negPlayer(g, neg, f); }
export function dureeContrat(neg: Neg, ans: number): void { neg.yrs = ans; }
/** Indemnité payée en trois fois (40 % tout de suite) ou d'un coup */
export function paiementEchelonne(neg: Neg, oui: boolean): void { neg.inst = oui; }
/** Clauses du contrat proposé : part variable (0, 0,1 ou 0,2), clause de descente, prime de montée, clause libératoire ;
 * intéressement à la revente cédé au club vendeur (0, 0,1 ou 0,2), seulement pendant la discussion avec le club */
export function clauseContrat(neg: Neg, k: 'pv' | 'cd' | 'pu' | 'lib' | 'rv', v: number | boolean): void {
  if (neg.stage === 'done') return;
  if (k === 'pv' || k === 'rv') {
    const x = [0, .1, .2].includes(+v) ? +v : 0;
    if (k === 'rv' && (neg.stage !== 'club' || neg.cid === 'ME' || neg.cid === 'FREE')) return;
    if (x) neg[k] = x; else delete neg[k];
  } else if (v) neg[k] = true; else delete neg[k];
}

// --- Académie ---
export function signerJeune(g: GameState, id: string): void {
  const k = g.acad.find(x => x.id === id);
  if (k) signKid(g, k);
  setForm(g);
}
export function libererJeune(g: GameState, id: string): void { g.acad = g.acad.filter(x => x.id !== id); }

// --- Staff médical ---
export function ameliorerMedical(g: GameState, k: 'doc' | 'kine'): void {
  g.med[k]++;
  g.cash -= MEDS[k].sal[g.med[k]] * sq2(g) * .5;
  log(g, `${MEDS[k].t} : passage au niveau ${g.med[k]}.`);
}
/** Spécialiste pour un blessé : 30 k€ (selon la division), indisponibilité réduite de 40 % */
export function envoyerSpecialiste(g: GameState, id: string): void {
  const p = S(g, id);
  if (!p) return;
  g.cash -= 30e3 * sq2(g); p.inj = Math.max(1, Math.ceil(p.inj! * .6)); p.spec = 1;
  log(g, `${p.n} envoyé chez un spécialiste : retour prévu dans ${p.inj} semaine${p.inj > 1 ? 's' : ''}.`);
}

// --- Finances ---
export function emprunter(g: GameState): void {
  const m = dm(g);
  g.cash += .5e6 * m; g.debt += .55e6 * m; g.actio -= 1;
  log(g, `Emprunt de ${money(.5e6 * m)}.`);
}
export function rembourser(g: GameState): void {
  const a = Math.min(g.debt, .5e6 * dm(g));
  g.cash -= a; g.debt -= a; g.actio += 2;
  log(g, `Remboursement anticipé de ${money(a)}.`);
}
/** Augmentation de capital : de l'argent frais, mais les actionnaires grincent (−12) ; lève les mesures de la DNCG */
export function augmenterCapital(g: GameState): void {
  g.cash += 1e6 * dm(g); g.actio -= 12; g.capRaise = 1;
  if (g.dncg) { g.dncg = null; log(g, 'Nouvelles garanties apportées : la DNCG lève ses mesures.'); }
  log(g, `Augmentation de capital : ${money(1e6 * dm(g))}.`);
}

// --- Stade ---
/** Chantier d'un équipement (niveau suivant) */
export function lancerChantier(g: GameState, k: string): void {
  const c = costOf(g, k), w = ITEMS[k].w[lv(g, k)] || 8;
  g.cash -= c; g.proj.push({ k, w, tot: w });
  log(g, `Lancement du chantier — ${projLabel(g, { k } as never)} (${money(c)}).`);
}
export function agrandirTribune(g: GameState, st: string): void {
  g.cash -= EXT * SEAT; g.proj.push({ k: 'ext', st, seats: EXT, w: 26, tot: 26 });
  log(g, `Lancement de l’agrandissement : ${g.inf!.st[st].n} (+${EXT} places).`);
}
export function couvrirTribune(g: GameState, st: string): void {
  g.cash -= 1.5e6; g.proj.push({ k: 'cov', st, w: 16, tot: 16 });
  log(g, `Lancement de la couverture : ${g.inf!.st[st].n}.`);
}
export function racheterStade(g: GameState): void {
  const c = g.cap * 800;
  g.cash -= c; g.inf!.own = true; g.media = cl(g.media + 5); g.actio = cl(g.actio + 5);
  log(g, `Le club rachète son stade à la mairie pour ${money(c)}.`);
  g.news.unshift(`${g.club.name} devient propriétaire de son stade`);
}

// --- Création de partie (avant que la partie existe : on modifie le paramétrage, Setup) ---
/** Profil de départ (PROF) */
export function choisirProfil(s: Setup, i: number): void { s.p = i; }
/** Couleurs (COLS) */
export function couleursDepart(s: Setup, i: number): void { s.c = i; }
/** Difficulté : 0 facile, 1 normale, 2 difficile */
export function choisirDifficulte(s: Setup, i: number): void { s.diff = i; }
/** Blason : forme (sh), motif (pat), symbole (sym), motif du maillot (jp) */
export function blasonDepart(s: Setup, k: string, v: number): void { s.cr[k] = v; }
export function nommerClub(s: Setup, t: string): void { s.name = t; }
/** Ville tapée : si c'est une vraie ville de la liste, elle est choisie, sinon ville inventée (sans effet) */
export function nommerVille(s: Setup, t: string): void { s.city = t; const i = villeNommee(t); if (i >= 0) s.v = i; else delete s.v; }
/** Vraie ville choisie sur la carte ; le nom du club suit s'il était « FC » + l'ancienne ville */
export function choisirVille(s: Setup, i: number): void {
  if (!VILLES[i]) return;
  if (s.name.trim() === 'FC ' + s.city.trim() || !s.name.trim()) s.name = 'FC ' + VILLES[i].n;
  s.city = VILLES[i].n; s.v = i;
}
/** Championnat de la base pour une division (0 = Ligue 3) : le club de départ choisi n'est plus valable */
export function ligueDeLaBase(s: Setup, d: 0 | 1 | 2, ligue: string): void { s[`m${d}`] = ligue; s.rc = ''; }
export function utiliserLaBase(s: Setup, oui: boolean): void { s.use = oui; }
/** Reprendre un vrai club de la base ('' : notre club fictif) */
export function clubDeDepart(s: Setup, club: string): void { s.rc = club; }
